import { test, expect } from '@playwright/test'
import { plantingView } from './garden-plant'

test('phone mode control stays visible without covering the shape palette', async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed layout check', 'NotAllowedError'))
  })
  await page.goto('/play/shapes')
  await page.getByRole('button', { name: "Let's play" }).click()
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 640 })
    const mode = page.getByRole('button', { name: 'Kids / Parents', exact: true })
    await expect(mode).toContainText('Kids')
    await expect(mode).toBeInViewport()
    const bounds = await mode.boundingBox()
    expect(bounds?.height).toBeGreaterThanOrEqual(48)
    expect(bounds?.y).toBeLessThan(30)
    for (const name of ['Add circle', 'Add square', 'Add triangle', 'Clear scene']) {
      const control = page.getByRole('button', { name, exact: true })
      expect(
        await control.evaluate((element) => {
          const rect = element.getBoundingClientRect()
          return element.contains(
            document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
          )
        }),
        `${width}px ${name}`,
      ).toBe(true)
    }
  }
  await page.screenshot({ path: `artifacts/mode-control-${info.project.name}-phone.png` })
})

test('Start enters fullscreen, exit pauses, Resume restores it, and End play releases it', async ({
  page,
}) => {
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true)
  await expect(page.locator('.site-header')).toHaveCount(0)
  await page.evaluate(() => document.exitFullscreen())
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true)
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'End play', exact: true }).click()
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible()
})

test('all worlds fill the viewport without page chrome, including denied fullscreen and ultrawide', async ({
  page,
}, testInfo) => {
  await plantingView(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Fullscreen denied', 'NotAllowedError'))
  })
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const sizes =
    testInfo.project.name === 'desktop'
      ? [
          { width: 1365, height: 900 },
          { width: 3840, height: 2160 },
        ]
      : [
          { width: 360, height: 640 },
          { width: 640, height: 360 },
        ]
  for (const size of sizes) {
    await page.setViewportSize(size)
    for (const [id, name] of [
      ['garden', 'Magic Garden'],
      ['animals', 'Animal Discovery'],
      ['shapes', 'Shape Playground'],
    ]) {
      await page
        .getByRole('navigation', { name: 'Play worlds' })
        .getByRole('button', { name, exact: true })
        .click()
      const scene = page.getByRole('group', { name: `${name} play area` })
      const bounds = await scene.boundingBox()
      expect(bounds).not.toBeNull()
      expect(bounds?.x).toBe(0)
      expect(bounds?.y).toBe(0)
      expect(bounds?.width).toBe(size.width)
      expect(bounds?.height).toBe(size.height)
      await expect(
        page.locator(
          '.site-header, .play-title-row, .play-bottom, .shape-instruction, .scene-invitation',
        ),
      ).toHaveCount(0)
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
        ),
      ).toBe(true)
      for (const control of await page
        .locator('.play-toolbar button:visible, .world-dock button')
        .all())
        await expect(control).toBeInViewport()
      if (id === 'animals') {
        for (const animal of await page.getByRole('button', { name: /^Hello, / }).all())
          await expect(animal).toBeInViewport()
      }
      if (id === 'garden') {
        await scene.click({ position: { x: size.width * 0.5, y: size.height * 0.6 } })
        await expect(scene.getByRole('button')).toHaveCount(1)
      }
      await page.screenshot({
        path: `artifacts/immersive-${testInfo.project.name}-${size.width}-${id}.png`,
      })
    }
  }
})
