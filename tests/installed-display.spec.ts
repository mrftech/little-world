import { test, expect, type Page } from '@playwright/test'

async function instrumentDisplay(page: Page) {
  await page.addInitScript(() => {
    const probe = { mode: 'standalone', requests: 0, locks: [] as string[][] }
    Object.assign(window, { displayProbe: probe })
    const matchMedia = window.matchMedia.bind(window)
    window.matchMedia = (query: string) => {
      const media = matchMedia(query)
      if (query.startsWith('(display-mode:'))
        Object.defineProperty(media, 'matches', {
          get: () => query === `(display-mode: ${probe.mode})`,
        })
      return media
    }
    Object.defineProperty(navigator, 'standalone', { get: () => probe.mode === 'legacy-ios' })
    const request = Element.prototype.requestFullscreen
    Element.prototype.requestFullscreen = function (options) {
      probe.requests++
      return request.call(this, options)
    }
    Object.defineProperty(navigator, 'keyboard', {
      value: {
        lock: async (codes: string[] = []) => {
          probe.locks.push(codes)
        },
        unlock: () => undefined,
      },
    })
  })
}

const displayProbe = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { displayProbe: { mode: string; requests: number; locks: string[][] } })
        .displayProbe,
  )

async function parentSettings(page: Page) {
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
}

test('installed Start/Resume/world switching respect the window; parent Fullscreen remains explicit and exits cleanly', async ({
  page,
}) => {
  await instrumentDisplay(page)
  await page.goto('/play/animals')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(page.getByRole('group', { name: 'Animal Discovery play area' })).toBeVisible()
  await page.getByRole('button', { name: 'Pause play' }).click()
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await page
    .getByRole('navigation', { name: 'Play worlds' })
    .getByRole('button', { name: 'Shape Playground', exact: true })
    .click()
  await expect(page.getByRole('group', { name: 'Shape Playground play area' })).toBeVisible()
  expect((await displayProbe(page)).requests).toBe(0)
  expect((await displayProbe(page)).locks).toEqual([])

  await parentSettings(page)
  await page.getByRole('button', { name: 'Fullscreen', exact: true }).click()
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  expect((await displayProbe(page)).requests).toBe(1)
  expect((await displayProbe(page)).locks).toEqual([])
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect.poll(async () => (await displayProbe(page)).locks).toEqual([[]])
  expect((await displayProbe(page)).requests).toBe(1)
  await page.evaluate(() => document.exitFullscreen())
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  expect((await displayProbe(page)).requests).toBe(1)
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull()

  await parentSettings(page)
  await page.getByRole('button', { name: 'End play', exact: true }).click()
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible()
  await expect(page.getByRole('button', { name: "Let's play" })).toBeFocused()
  expect((await displayProbe(page)).requests).toBe(1)
})

test('native fullscreen, legacy iOS, and other app windows skip redundant requests and support both orientations', async ({
  page,
}, testInfo) => {
  await instrumentDisplay(page)
  for (const mode of ['fullscreen', 'legacy-ios', 'minimal-ui', 'window-controls-overlay']) {
    await page.goto('/play/garden')
    await page.evaluate((mode) => {
      ;(window as unknown as { displayProbe: { mode: string } }).displayProbe.mode = mode
    }, mode)
    await page.getByRole('button', { name: "Let's play" }).click()
    const scene = page.getByRole('group', { name: 'Magic Garden play area' })
    await expect(scene).toBeVisible()
    await page.getByRole('button', { name: 'Pause play' }).click()
    await page.getByRole('button', { name: 'Keep exploring' }).click()
    for (const size of [
      { width: 360, height: 640 },
      { width: 640, height: 360 },
    ]) {
      await page.setViewportSize(size)
      await expect(scene).toHaveCSS('width', `${size.width}px`)
      await expect(scene).toHaveCSS('height', `${size.height}px`)
      for (const label of await page.locator('.world-dock .ui-control-label').all()) {
        expect(
          await label.evaluate((element) => {
            const range = document.createRange()
            range.selectNodeContents(element)
            return range.getClientRects().length
          }),
          await label.innerText(),
        ).toBe(1)
      }
      for (const control of await page
        .locator('.play-toolbar button:visible, .world-dock button')
        .all())
        await expect(control).toBeInViewport()
    }
    expect((await displayProbe(page)).requests, mode).toBe(0)
    expect((await displayProbe(page)).locks, mode).toEqual([])
  }
  // Installed display mode is emulated; the fullscreen action above uses the real API.
  await page.screenshot({ path: `artifacts/installed-${testInfo.project.name}-landscape.png` })
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.orientation).toBeUndefined()
  expect(manifest.display_override).toBeUndefined()
  expect(await page.evaluate(() => document.pointerLockElement)).toBeNull()
})
