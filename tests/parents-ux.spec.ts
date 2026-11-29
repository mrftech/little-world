import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { openParentSettings as openParents } from './parent-settings'
import { plantingView } from './garden-plant'

test.use({ serviceWorkers: 'block' })

async function windowed(page: Page) {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed UX check', 'NotAllowedError'))
  })
}

test('closing Parents does not steal focus from a newly focused control', async ({ page }) => {
  await windowed(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const parents = await openParents(page)
  await page.clock.install()
  await page.clock.pauseAt(new Date())
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(parents).toHaveCount(0)
  const mode = page.locator('.mode-control[data-mode="kids"] button')
  await mode.focus()
  await page.clock.runFor(20)
  await expect(mode).toBeFocused()
  await openParents(page)
  await expect(page.locator('.garden-plant')).toHaveCount(0)
})

test('one top mode control survives scrolling, backgrounding and direct resume', async ({
  page,
}, info) => {
  await plantingView(page)
  await windowed(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('group', { name: 'Magic Garden play area' }).press('a')
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  const mode = page.getByRole('button', { name: 'Kids / Parents', exact: true })
  const before = await mode.boundingBox()
  await openParents(page)
  await expect(page.locator('[data-mode-toggle]')).toHaveCount(1)
  await mode.focus()
  await expect(mode).toHaveCSS('outline-style', 'solid')
  await expect(mode).toHaveCSS('outline-color', 'rgb(53, 92, 67)')
  const bounds = await mode.boundingBox()
  expect(bounds?.height).toBeGreaterThanOrEqual(48)
  expect(bounds?.x).toBeCloseTo(before?.x ?? 0, 0)
  expect(bounds?.y).toBeCloseTo(before?.y ?? 0, 0)
  await page
    .getByRole('button', { name: 'Reset preferences', exact: true })
    .scrollIntoViewIfNeeded()
  await expect(mode).toBeInViewport()
  await page.getByRole('tab', { name: 'Settings', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Guide', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Device setup & installation', exact: true }).click()
  await page.getByRole('button', { name: 'Android: app pinning', exact: true }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(
    page.getByRole('button', { name: 'Android: app pinning', exact: true }),
  ).toHaveAttribute('aria-expanded', 'true')
  await expect(mode).toBeInViewport()
  await page.screenshot({ path: 'artifacts/parents-guide-' + info.project.name + '.png' })
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    axe.violations.filter((issue) => ['serious', 'critical'].includes(issue.impact ?? '')),
  ).toEqual([])
  await mode.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  await expect(page.getByRole('group', { name: 'Magic Garden play area' })).toBeFocused()
  for (const action of ['Enter', 'Space', 'assistive']) {
    await openParents(page)
    if (action === 'assistive') await mode.evaluate((el) => (el as HTMLButtonElement).click())
    else await mode.press(action)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await openParents(page)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeFocused()
})

test('welcome has one return action; reset supports focus, Escape, feedback and tab navigation', async ({
  page,
}) => {
  await page.goto('/parents')
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Return to welcome', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'End play', exact: true })).toHaveCount(0)
  const sound = page.getByRole('switch', { name: 'Gentle sounds', exact: true })
  await sound.click()
  await expect(page.getByRole('button', { name: 'Preview sound', exact: true })).toBeDisabled()
  const reset = page.getByRole('button', { name: 'Reset preferences', exact: true })
  await reset.click()
  await expect(page.getByRole('button', { name: 'Keep settings', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(reset).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(sound).not.toBeChecked()
  await reset.click()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(reset).toBeFocused()
  await expect(sound).toBeChecked()
  await expect(page.getByRole('status').filter({ hasText: 'Preferences reset.' })).toBeVisible()
  await page.getByRole('tab', { name: 'Settings', exact: true }).press('End')
  await expect(page.getByRole('tab', { name: 'Guide', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.keyboard.press('Home')
  await expect(page.getByRole('tab', { name: 'Settings', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
  await expect(page.getByText("Let's find a real leaf.", { exact: true })).toHaveCount(0)
})

test('device motion, storage failures and short screens have truthful, usable controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    }
  })
  await page.goto('/parents')
  const motion = page.getByRole('switch', { name: 'Less movement', exact: true })
  await expect(motion).toBeChecked()
  await expect(motion).toBeDisabled()
  await page.getByRole('switch', { name: 'Gentle sounds', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('could not save')
  await page.setViewportSize({ width: 640, height: 360 })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeInViewport()
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
})

test('sound preview works in Parents and respects mute and zero volume', async ({ page }) => {
  await page.goto('/parents')
  const preview = page.getByRole('button', { name: 'Preview sound', exact: true })
  await preview.click()
  await expect(page.getByRole('status').filter({ hasText: 'Sound preview played.' })).toBeVisible()
  await page.getByRole('slider', { name: 'Sound level', exact: true }).press('Home')
  await expect(preview).toBeDisabled()
  await expect(page.getByText('Raise the sound level to preview.', { exact: true })).toBeVisible()
  await page.getByRole('slider', { name: 'Sound level', exact: true }).press('PageUp')
  await expect(preview).toBeEnabled()
  await page.getByRole('switch', { name: 'Gentle sounds', exact: true }).click()
  await expect(preview).toBeDisabled()
})

/** Six full animal clips, six call-only clips, and the garden and shape effects. */
const CLIP_COUNT = 202

test('a stalled preview times out without losing controls or starting a late sound', async ({
  page,
}) => {
  await page.clock.install()
  let release = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let requests = 0
  let responses = 0
  await page.route('**/audio/*.mp3', async (route) => {
    requests++
    await gate
    await route.continue()
  })
  page.on('response', (response) => {
    if (response.url().includes('/audio/')) responses++
  })
  await page.goto('/parents')
  const preview = page.getByRole('button', { name: 'Preview sound', exact: true })
  await preview.click()
  await expect.poll(() => requests).toBe(CLIP_COUNT)
  await expect(preview).toBeDisabled()
  await page.clock.runFor(8100)
  await expect(preview).toBeEnabled()
  const timeout = page.getByRole('status').filter({ hasText: 'Preview did not start.' })
  await expect(timeout).toBeVisible()
  release()
  await expect.poll(() => responses).toBe(CLIP_COUNT)
  await page.clock.runFor(500)
  await expect(timeout).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Sound preview played.' })).toHaveCount(0)
})
