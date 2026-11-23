import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { createProductionHost } from './production-host'
import { openParentSettings as openParents } from './parent-settings'

async function startWorld(page: Page, world: string) {
  await page.goto(`/play/${world}`)
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(page.getByRole('group', { name: /play area/ })).toBeVisible()
}

test('parent settings close back to welcome without disabling Start', async ({ page }) => {
  await page.goto('/')
  const parents = await openParents(page)
  await page.keyboard.press('Escape')
  await expect(parents).toHaveCount(0)
  await expect(page).toHaveURL('/')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
})

test('start guard, deterministic keyboard play, flooding, and fresh world state', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await startWorld(page, 'garden')
  const scene = page.getByRole('group', { name: 'Magic Garden play area' })
  await scene.press('a')
  await expect(scene.getByRole('button')).toHaveCount(1)
  await scene.dispatchEvent('keydown', { key: 'b', repeat: true })
  await scene.dispatchEvent('keydown', { key: 'c', ctrlKey: true })
  await expect(scene.getByRole('button')).toHaveCount(1)
  await scene.evaluate((element) => {
    for (let i = 0; i < 1000; i++)
      element.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }))
  })
  expect(await scene.getByRole('button').count()).toBeLessThanOrEqual(4)
  await page.getByRole('button', { name: 'Choose another world' }).click()
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
  await page.getByRole('button', { name: /Magic Garden/ }).click()
  await expect(scene.getByRole('button')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible()
  expect(errors).toEqual([])
})

test('all animals respond visually and every bundled audio clip decodes', async ({ page }) => {
  await startWorld(page, 'animals')
  await page.getByRole('button', { name: 'Cow says moo!', exact: true }).click()
  await expect(
    page
      .getByRole('group', { name: 'Animal Discovery play area' })
      .getByText('Cow says moo!', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: / says / })).toHaveCount(6)
  const durations = await page.evaluate(async () => {
    const context = new AudioContext()
    try {
      return await Promise.all(
        ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog', 'garden', 'shape'].map(async (id) => {
          const response = await fetch(`/audio/${id}.mp3`)
          const buffer = await context.decodeAudioData(await response.arrayBuffer())
          return buffer.duration
        }),
      )
    } finally {
      await context.close()
    }
  })
  expect(durations).toHaveLength(8)
  durations.forEach((duration) => {
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBeLessThanOrEqual(3)
  })
})

test('shapes support keyboard movement, cancel, and pointer select-then-place', async ({
  page,
}) => {
  await startWorld(page, 'shapes')
  await page.getByRole('button', { name: 'Add circle', exact: true }).click()
  const shape = page.getByRole('button', { name: 'Circle shape 1', exact: true })
  const initial = await shape.getAttribute('style')
  await shape.press('Enter')
  await expect(shape).toHaveAttribute('aria-pressed', 'true')
  await shape.press('ArrowRight')
  expect(await shape.getAttribute('style')).not.toBe(initial)
  await shape.press('Escape')
  await expect(shape).toHaveAttribute('style', initial ?? '')
  await shape.click()
  const scene = page.getByRole('group', { name: 'Shape Playground play area' })
  const bounds = await scene.boundingBox()
  if (!bounds) throw new Error('Missing shape scene')
  await scene.click({ position: { x: bounds.width * 0.75, y: bounds.height * 0.7 } })
  await expect(shape).toHaveAttribute('aria-pressed', 'false')
  expect(await shape.getAttribute('style')).not.toBe(initial)
})

test('parent settings open directly on reload, retain preferences, and reset only after confirmation', async ({
  page,
}) => {
  await startWorld(page, 'garden')
  await openParents(page)
  await page.getByRole('switch', { name: 'Gentle sounds' }).click()
  const slider = page.getByRole('slider', { name: 'Sound level', exact: true })
  await slider.press('Home')
  for (let i = 0; i < 5; i++) await slider.press('PageUp')
  await expect(slider).toHaveAttribute('aria-valuenow', '50')
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Gentle sounds' })).not.toBeChecked()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}'),
  )
  expect(stored.muted).toBe(true)
  expect(stored.volume).toBe(0.25)
  await page.getByRole('button', { name: 'Reset preferences', exact: true }).click()
  expect(
    await page.evaluate(() => localStorage.getItem('littleworld.preferences.v1')),
  ).not.toBeNull()
  await page.getByRole('button', { name: 'Keep settings', exact: true }).click()
  await expect(page.getByRole('switch', { name: 'Gentle sounds' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Reset preferences', exact: true }).click()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('littleworld.preferences.v1'))).toBeNull()
})

test('shared custom controls support pointer, keyboard, focus return, and inline confirmation', async ({
  page,
}, testInfo) => {
  const browserDialogs: string[] = []
  page.on('dialog', async (dialog) => {
    browserDialogs.push(dialog.type())
    await dialog.dismiss()
  })
  await startWorld(page, 'garden')
  await openParents(page)
  const reminder = page.getByRole('combobox', { name: 'A gentle break reminder' })
  await reminder.click()
  await expect(page.getByRole('listbox')).toHaveAttribute('data-ui', 'select-content')
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    accessibility.violations.filter((issue) =>
      ['serious', 'critical'].includes(issue.impact ?? ''),
    ),
  ).toEqual([])
  await page.screenshot({
    path: `artifacts/${testInfo.project.name}-custom-select.png`,
    fullPage: true,
  })
  await page.getByRole('option', { name: '15 minutes', exact: true }).click()
  await expect(reminder).toBeFocused()
  await expect(reminder).toHaveText('15 minutes')
  await reminder.press('ArrowDown')
  await expect(page.getByRole('option', { name: '15 minutes', exact: true })).toBeFocused()
  await page.keyboard.press('End')
  await expect(page.getByRole('option', { name: '20 minutes', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(reminder).toHaveText('20 minutes')
  await reminder.press('ArrowDown')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(reminder).toBeFocused()
  const slider = page.getByRole('slider', { name: 'Sound level', exact: true })
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuenow', '100')
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuenow', '0')
  const track = await page.locator('.ui-slider-track').boundingBox()
  if (!track) throw new Error('Custom slider track missing')
  const x = track.x + track.width * 0.75
  const y = track.y + track.height / 2
  if (testInfo.project.name === 'touch') await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  const value = Number(await slider.getAttribute('aria-valuenow'))
  expect(value).toBeGreaterThanOrEqual(70)
  expect(value).toBeLessThanOrEqual(80)
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}'),
  )
  expect(stored.reminderMinutes).toBe(20)
  expect(stored.volume).toBe(value / 200)
  const motion = page.getByRole('switch', { name: 'Less movement' })
  await motion.press('Space')
  await expect(motion).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Reset preferences', exact: true }).click()
  await expect(page.locator('[data-ui="confirm-panel"]')).toBeVisible()
  await page.getByRole('button', { name: 'Keep settings', exact: true }).click()
  await expect(page.locator('[data-ui="confirm-panel"]')).toHaveCount(0)
  await expect(page.locator('select:visible, input[type="range"]:visible')).toHaveCount(0)
  await expect(page.locator('button:not([data-ui])')).toHaveCount(0)
  expect(browserDialogs).toEqual([])
})

test('pause is explicit, focus stays in the dialog, and background loss pauses', async ({
  page,
}) => {
  await startWorld(page, 'garden')
  await page.getByRole('button', { name: 'Pause play' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Keep exploring' }).focus()
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab')
  expect(
    await page.getByRole('dialog').evaluate((element) => element.contains(document.activeElement)),
  ).toBe(true)
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('offline preparation supports cold offline deep links and every world', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page.getByText('Ready for offline play', { exact: true })).toBeVisible({
    timeout: 25000,
  })
  await context.setOffline(true)
  await page.close()
  const offlinePage = await context.newPage()
  await offlinePage.goto('/play/animals')
  await offlinePage.getByRole('button', { name: "Let's play" }).click()
  expect(
    await offlinePage.evaluate(async () => {
      const fonts = await Promise.all(
        ['400 18px "LittleWorld Reading"', '700 24px "LittleWorld Reading"', '800 48px Nunito'].map(
          (face) => document.fonts.load(face),
        ),
      )
      return fonts.map((faces) => faces.length)
    }),
  ).toEqual([1, 1, 1])
  await offlinePage.getByRole('button', { name: 'Dog says woof!', exact: true }).click()
  await expect(
    offlinePage
      .getByRole('group', { name: 'Animal Discovery play area' })
      .getByText('Dog says woof!', { exact: true }),
  ).toBeVisible()
  for (const title of ['Magic Garden', 'Shape Playground']) {
    await offlinePage.getByRole('button', { name: 'Choose another world' }).click()
    await offlinePage.getByRole('button', { name: new RegExp(title) }).click()
    await expect(offlinePage.getByRole('group', { name: /play area/ })).toBeVisible()
  }
  await openParents(offlinePage)
  await offlinePage.getByRole('tab', { name: 'Guide' }).click()
  await expect(
    offlinePage.getByRole('heading', { name: 'Play together, stay nearby.' }),
  ).toBeVisible()
  await offlinePage
    .getByRole('button', { name: 'Device setup & installation', exact: true })
    .click()
  for (const title of [
    'Device setup & installation',
    'iPhone & iPad: Guided Access',
    'Android: app pinning',
    'Windows: Assigned Access',
  ])
    await expect(offlinePage.getByRole('heading', { name: title, exact: true })).toBeAttached()
  await expect(
    offlinePage.getByText(/check that unpinning requires your screen lock/),
  ).toBeAttached()
  await expect(
    offlinePage.getByText(/browser kiosk launch alone does not configure Windows restrictions/),
  ).toBeAttached()
  const helpLinks = offlinePage.locator('.device-links a')
  await expect(helpLinks).toHaveCount(3)
  for (const link of await helpLinks.all()) {
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  }
})

test('production privacy and headers: no external runtime requests', async ({ page }) => {
  const external: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:5174/')) external.push(request.url())
  })
  const response = await page.goto('/')
  const headers = response?.headers() ?? {}
  expect(headers['content-security-policy']).toContain("script-src 'self'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('button', { name: /Animal Discovery/ }).click()
  await page.getByRole('button', { name: 'Cow says moo!', exact: true }).click()
  expect(external).toEqual([])
})

test('core screens have no serious accessibility violations or horizontal overflow', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const issues: { step: string; id: string; targets: unknown[] }[] = []
  for (const step of [
    'welcome',
    'chooser',
    'garden',
    'animals',
    'shapes',
    'parent-settings',
    'guide',
  ]) {
    if (step === 'chooser') await page.getByRole('button', { name: "Let's play" }).click()
    if (step === 'garden') await page.getByRole('button', { name: /Magic Garden/ }).click()
    if (step === 'animals' || step === 'shapes') {
      await page.getByRole('button', { name: 'Choose another world' }).click()
      await page
        .getByRole('button', { name: step === 'animals' ? /Animal Discovery/ : /Shape Playground/ })
        .click()
    }
    if (step === 'parent-settings') {
      await openParents(page)
    }
    if (step === 'guide') await page.getByRole('tab', { name: 'Guide' }).click()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    issues.push(
      ...results.violations
        .filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))
        .map((violation) => ({
          step,
          id: violation.id,
          targets: violation.nodes.map((node) => node.target),
        })),
    )
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (step === 'welcome' || step === 'garden' || step === 'guide')
      await page.screenshot({
        path: `artifacts/${testInfo.project.name}-${step}.png`,
        fullPage: true,
      })
  }
  expect(issues).toEqual([])
})

test('native touch produces exactly one response and landscape controls stay reachable', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'touch', 'Native touch coverage uses the touch project')
  // Emulate orientation with a resizable window; actual fullscreen is covered separately.
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Emulated resizable device', 'NotAllowedError'))
  })
  await startWorld(page, 'garden')
  const scene = page.getByRole('group', { name: 'Magic Garden play area' })
  const box = await scene.boundingBox()
  if (!box) throw new Error('Garden not visible')
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  await expect(scene.getByRole('button')).toHaveCount(1)
  await page.setViewportSize({ width: 640, height: 360 })
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Pause play' })).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: 'artifacts/touch-landscape.png', fullPage: true })
})

test('operating-system reduced motion is honored without overriding it in settings', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await startWorld(page, 'garden')
  await page.getByRole('group', { name: 'Magic Garden play area' }).press('a')
  expect(
    await page
      .getByRole('button', { name: 'Flower 1', exact: true })
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe('none')
  await openParents(page)
  await expect(
    page.getByText('Your device already asks for reduced motion. We honor that.'),
  ).toBeVisible()
})

test('failed offline preparation is honest and retry repairs missing cached content', async ({
  page,
}) => {
  const host = await createProductionHost(true)
  try {
    await page.goto(host.url)
    await expect(page.getByText('Offline play not ready', { exact: true })).toBeVisible({
      timeout: 25000,
    })
    host.allowAudio()
    await openParents(page)
    await page.getByRole('button', { name: 'Retry', exact: true }).click()
    await expect(
      page.getByRole('dialog').getByText('Ready for offline play', { exact: true }),
    ).toBeVisible({
      timeout: 25000,
    })
  } finally {
    await host.close()
  }
})

async function activeWorkerVersion(page: Page) {
  return page.evaluate(
    () =>
      new Promise<string>((accept) => {
        const channel = new MessageChannel()
        const timer = setTimeout(() => accept('unavailable'), 1500)
        channel.port1.onmessage = (event) => {
          clearTimeout(timer)
          channel.port1.close()
          accept(String(event.data))
        }
        navigator.serviceWorker.controller?.postMessage('TEST_VERSION', [channel.port2])
      }),
  )
}

test('Update now on welcome applies a waiting version without reloading another window', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Same-engine update lifecycle is covered once')
  const host = await createProductionHost()
  try {
    await page.goto(host.url)
    await expect(page.getByText('Ready for offline play', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: "Let's play" }).click()
    await page.getByRole('button', { name: /Magic Garden/ }).click()
    await page.locator('body').evaluate((element) => {
      element.dataset.instance = 'keep-this-play-session'
    })
    const other = await context.newPage()
    await other.goto(host.url)
    await expect(other.getByText('Ready for offline play', { exact: true })).toBeVisible()
    await expect(other.getByRole('button', { name: 'Update now' })).toHaveCount(0)
    await other.locator('body').evaluate((element) => {
      element.dataset.instance = 'replace-this-welcome'
    })
    // A recent automatic attempt in this window leaves the update to the button.
    await other.evaluate(() =>
      sessionStorage.setItem('littleworld.autoUpdateAt', String(Date.now())),
    )
    host.nextVersion()
    await other.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update()
    })
    await other.getByRole('button', { name: 'Update now' }).click()
    await expect(other.locator('body')).not.toHaveAttribute('data-instance')
    await expect.poll(() => activeWorkerVersion(other)).toBe('B')
    await expect(other.getByRole('button', { name: "Let's play" })).toBeVisible()
    await expect(other.getByRole('button', { name: 'Update now' })).toHaveCount(0)
    await expect(page.locator('body')).toHaveAttribute('data-instance', 'keep-this-play-session')
  } finally {
    await host.close()
  }
})

test('an idle welcome window updates itself; a window in play follows only after play ends', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Same-engine update lifecycle is covered once')
  const host = await createProductionHost()
  try {
    await page.goto(host.url)
    await expect(page.getByText('Ready for offline play', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: "Let's play" }).click()
    await page.getByRole('button', { name: /Magic Garden/ }).click()
    await page.locator('body').evaluate((element) => {
      element.dataset.instance = 'keep-this-play-session'
    })
    const other = await context.newPage()
    await other.goto(host.url)
    await expect(other.getByText('Ready for offline play', { exact: true })).toBeVisible()
    await other.locator('body').evaluate((element) => {
      element.dataset.instance = 'replace-this-welcome'
    })
    host.nextVersion()
    await other.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update()
    })
    await expect(other.locator('body')).not.toHaveAttribute('data-instance')
    await expect.poll(() => activeWorkerVersion(other)).toBe('B')
    await expect(other.getByRole('button', { name: "Let's play" })).toBeVisible()
    await expect(other.getByRole('button', { name: 'Update now' })).toHaveCount(0)
    await expect(page.locator('body')).toHaveAttribute('data-instance', 'keep-this-play-session')
    await other.close()
    // Ending play returns this window to an idle welcome, where it catches up.
    await page.bringToFront()
    await openParents(page)
    await page.getByRole('button', { name: 'End play' }).click()
    await expect(page.locator('body')).not.toHaveAttribute('data-instance')
    await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible()
  } finally {
    await host.close()
  }
})

test('a new worker waits for both windows to close and never reloads active play', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Same-engine update lifecycle is covered once')
  const host = await createProductionHost()
  try {
    await page.goto(host.url)
    await expect(page.getByText('Ready for offline play', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: "Let's play" }).click()
    await page.getByRole('button', { name: /Magic Garden/ }).click()
    const other = await context.newPage()
    await other.goto(host.url)
    await expect(other.getByText('Ready for offline play', { exact: true })).toBeVisible()
    // An idle welcome window would apply the update itself; both are in play.
    await other.getByRole('button', { name: "Let's play" }).click()
    await other.getByRole('button', { name: /Magic Garden/ }).click()
    await page.bringToFront()
    if (await page.getByRole('button', { name: 'Keep exploring' }).isVisible())
      await page.getByRole('button', { name: 'Keep exploring' }).click()
    await page.locator('body').evaluate((element) => {
      element.dataset.instance = 'keep-this-play-session'
    })
    host.nextVersion()
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update()
    })
    await expect
      .poll(() =>
        page.evaluate(
          async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state,
        ),
      )
      .toBe('installed')
    expect(await activeWorkerVersion(page)).toBe('A')
    await expect(page.locator('body')).toHaveAttribute('data-instance', 'keep-this-play-session')
    await other.close()
    expect(await activeWorkerVersion(page)).toBe('A')
    await page.close()
    const reopened = await context.newPage()
    await reopened.goto(host.url)
    await expect.poll(() => activeWorkerVersion(reopened)).toBe('B')
    await expect(reopened.getByRole('button', { name: "Let's play" })).toBeVisible()
  } finally {
    await host.close()
  }
})
