import { test, expect, type Page } from '@playwright/test'

async function prepareHold(page: Page) {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed test', 'NotAllowedError'))
  })
  await page.clock.install()
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 100))
  return page.getByRole('button', { name: 'Kids / Parents', exact: true })
}

test('Parents requires a continuous hold and opens settings directly once with no arithmetic step', async ({
  page,
}, testInfo) => {
  const parents = await prepareHold(page)
  await parents.click()
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  await parents.hover()
  await page.mouse.down()
  await page.clock.runFor(1000)
  const progress = await parents.evaluate((el) =>
    Number((el as HTMLElement).style.getPropertyValue('--hold-progress')),
  )
  expect(progress).toBeGreaterThan(0.45)
  expect(progress).toBeLessThan(0.55)
  await expect(parents).toHaveAttribute('data-hold-state', 'holding')
  await parents.screenshot({ path: `artifacts/hold-${testInfo.project.name}-halfway.png` })
  await page.mouse.up()
  await page.clock.runFor(2500)
  await expect(parents).toHaveAttribute('data-hold-state', 'idle')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  expect(
    await parents.evaluate((el) => (el as HTMLElement).style.getPropertyValue('--hold-progress')),
  ).toBe('0')

  await page.mouse.down()
  await page.clock.runFor(1900)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  await page.clock.runFor(200)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await page.mouse.up()
  await page.clock.runFor(3000)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(1)
  await expect(page.getByRole('switch', { name: 'Gentle sounds' })).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Open parent settings/ })).toHaveCount(0)
  await page.screenshot({ path: `artifacts/parents-direct-${testInfo.project.name}.png` })
})

test('hold is canceled by leaving the target, focus loss, hidden page, fullscreen changes and navigation', async ({
  page,
}) => {
  const parents = await prepareHold(page)
  for (const reason of ['leave', 'blur', 'hidden', 'fullscreen', 'capture', 'cancel']) {
    await parents.hover()
    await page.mouse.down()
    await page.clock.runFor(600)
    if (reason === 'leave') await page.mouse.move(0, 300)
    else
      await parents.evaluate((el, reason) => {
        if (reason === 'blur') window.dispatchEvent(new Event('blur'))
        if (reason === 'hidden') {
          Object.defineProperty(document, 'hidden', { configurable: true, value: true })
          document.dispatchEvent(new Event('visibilitychange'))
          delete (document as unknown as { hidden?: boolean }).hidden
        }
        if (reason === 'fullscreen') document.dispatchEvent(new Event('fullscreenchange'))
        if (reason === 'capture') el.releasePointerCapture(1)
        if (reason === 'cancel')
          el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }))
      }, reason)
    await page.clock.runFor(2500)
    await expect(parents, reason).toHaveAttribute('data-hold-state', 'idle')
    await page.mouse.up()
    await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  }
  await parents.hover()
  await page.mouse.down()
  await page.clock.runFor(500)
  // Route changes unmount the old hold even when the header itself persists.
  await page.getByRole('button', { name: "Let's play" }).press('Enter')
  await page.mouse.up()
  await page.clock.runFor(2500)
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
})

test('keyboard, assistive activation, and Pause → Parents provide non-hold access', async ({
  page,
}) => {
  const parents = await prepareHold(page)
  await parents.dispatchEvent('keydown', { key: 'Enter', repeat: true })
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  for (const action of ['Enter', 'Space', 'assistive']) {
    if (action === 'assistive') await parents.evaluate((el) => (el as HTMLButtonElement).click())
    else await parents.press(action)
    await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.clock.runFor(20)
    await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
    await expect(parents).toBeFocused()
  }
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('button', { name: /Shape Playground/ }).click()
  await page.getByRole('button', { name: 'Choose another world' }).press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('native touch taps cancel, secondary fingers do not take ownership, and a held touch opens Parents', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'touch', 'Native touch belongs to the touch project')
  const parents = await prepareHold(page)
  await parents.tap()
  await page.clock.runFor(2200)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  const box = await parents.boundingBox()
  if (!box) throw new Error('Parents control missing')
  const client = await context.newCDPSession(page)
  const first = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 0 }
  const second = { x: first.x + 8, y: first.y + 8, id: 1 }
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
  await page.clock.runFor(700)
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await page.clock.runFor(2200)
  await expect(parents).toHaveAttribute('data-hold-state', 'idle')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
  await page.clock.runFor(700)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [first, second],
  })
  await page.clock.runFor(700)
  // Move only the secondary contact away; the original contact owns the hold.
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [first, { ...second, x: 10, y: 300 }],
  })
  await page.clock.runFor(400)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toHaveCount(0)
  await page.clock.runFor(400)
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('.mode-control')).toHaveAttribute('data-mode', 'parents')
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
  await page.clock.runFor(2200)
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.mode-control')).toHaveAttribute('data-mode', 'kids')
  await client.detach()
})

test('fullscreen integration requests all available keys, releases on exit, retries on Resume, and ends cleanly', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const calls: string[][] = []
    let releases = 0
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: {
        lock: async (codes: string[] = []) => {
          calls.push(codes)
        },
        unlock: () => {
          releases++
        },
      },
    })
    Object.assign(window, {
      keyboardProbe: {
        calls,
        get releases() {
          return releases
        },
      },
    })
  })
  await page.goto('/play/shapes')
  await page.getByRole('button', { name: "Let's play" }).click()
  const probe = () =>
    page.evaluate(
      () =>
        (window as unknown as { keyboardProbe: { calls: string[][]; releases: number } })
          .keyboardProbe,
    )
  await expect.poll(async () => (await probe()).calls).toEqual([[]])
  await page.evaluate(() => document.exitFullscreen())
  await expect.poll(async () => (await probe()).releases).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await expect.poll(async () => (await probe()).calls).toEqual([[], []])
  const beforeParents = (await probe()).releases
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await expect.poll(async () => (await probe()).releases).toBeGreaterThan(beforeParents)
  const previous = (await probe()).releases
  await page.getByRole('button', { name: 'End play', exact: true }).click()
  expect((await probe()).releases).toBeGreaterThanOrEqual(previous)
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true)
})
