import { test, expect } from '@playwright/test'
import { plantingView } from './garden-plant'

test('one unblurred top control holds both ways and stays outside scrolling settings', async ({
  page,
}, info) => {
  await plantingView(page)
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed mode check', 'NotAllowedError'))
  })
  await page.clock.install()
  for (const size of [
    { width: 1365, height: 900 },
    { width: 360, height: 640 },
    { width: 320, height: 640 },
    { width: 640, height: 360 },
  ]) {
    await page.setViewportSize(size)
    await page.goto('/play/garden')
    await page.getByRole('button', { name: "Let's play" }).click()
    await page.getByRole('group', { name: 'Magic Garden play area' }).press('a')
    await page.evaluate(() => document.fonts.ready)
    const mode = page.getByRole('button', { name: 'Kids / Parents', exact: true })
    const before = await mode.boundingBox()
    await mode.click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await mode.hover()
    await page.mouse.down()
    await page.clock.runFor(900)
    await page.mouse.up()
    await page.clock.runFor(1500)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await mode.hover()
    await page.mouse.down()
    await page.clock.runFor(2200)
    await page.mouse.up()
    await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
    await expect(page.locator('[data-mode-toggle]')).toHaveCount(1)
    await expect(page.locator('.mode-control')).toHaveAttribute('data-mode', 'parents')
    await expect(page.getByRole('button', { name: /^(Start|Resume) Kid Mode$/ })).toHaveCount(0)
    const after = await mode.boundingBox()
    expect(after?.y).toBeLessThan(20)
    expect(after?.x).toBeCloseTo(before?.x ?? 0, 0)
    expect(after?.y).toBeCloseTo(before?.y ?? 0, 0)
    await page
      .getByRole('button', { name: 'Reset preferences', exact: true })
      .scrollIntoViewIfNeeded()
    await page.getByRole('tab', { name: 'Guide', exact: true }).click()
    await page.getByRole('button', { name: 'Device setup & installation', exact: true }).click()
    await page.getByRole('tabpanel', { name: 'Guide', exact: true }).evaluate((el) => {
      el.scrollTop = el.scrollHeight
    })
    await expect(mode).toBeInViewport()
    expect(
      await mode.evaluate((el) => {
        const box = el.getBoundingClientRect()
        if (!el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)))
          return false
        for (let node: Element | null = el; node; node = node.parentElement) {
          if (
            node.hasAttribute('inert') ||
            node.getAttribute('aria-hidden') === 'true' ||
            getComputedStyle(node).filter !== 'none'
          )
            return false
        }
        return true
      }),
    ).toBe(true)
    await page.screenshot({ path: `artifacts/mode-parents-${info.project.name}-${size.width}.png` })
    await mode.click()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await mode.hover()
    await page.mouse.down()
    await page.clock.runFor(2200)
    await page.mouse.up()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.mode-control')).toHaveAttribute('data-mode', 'kids')
    await expect(page.locator('[data-mode-toggle]')).toHaveCount(1)
    await expect(page.locator('.garden-plant')).toHaveCount(1)
    await page.screenshot({ path: `artifacts/mode-kids-${info.project.name}-${size.width}.png` })
  }
})
