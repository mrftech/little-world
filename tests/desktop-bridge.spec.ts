import { test, expect, type Page } from '@playwright/test'
import { openParentSettings } from './parent-settings'
import { plantingView } from './garden-plant'

type Probe = {
  enabled: boolean
  playing: boolean
  deny: boolean
  holdAcknowledgement: boolean
  fullscreen: number
  messages: Array<Record<string, unknown>>
  deliver: (message: Record<string, unknown>) => void
}
declare global {
  interface Window {
    desktopProbe: Probe
  }
}

async function instrumentHost(page: Page) {
  await page.addInitScript(() => {
    const callbacks = new Set<(event: MessageEvent) => void>()
    const probe: Probe = {
      enabled: false,
      playing: false,
      deny: false,
      holdAcknowledgement: false,
      fullscreen: 0,
      messages: [],
      deliver: (data) =>
        callbacks.forEach((callback) => callback(new MessageEvent('message', { data }))),
    }
    window.desktopProbe = probe
    Object.defineProperty(window, '__LITTLEWORLD_DESKTOP__', { value: 1 })
    Object.defineProperty(window, 'chrome', {
      configurable: true,
      value: {
        webview: {
          addEventListener: (_: string, callback: (event: MessageEvent) => void) =>
            callbacks.add(callback),
          removeEventListener: (_: string, callback: (event: MessageEvent) => void) =>
            callbacks.delete(callback),
          postMessage: (message: Record<string, unknown>) => {
            probe.messages.push(message)
            if (message.type === 'playState') probe.playing = message.playing === true
            if (message.type === 'setKidMode')
              probe.enabled = !probe.deny && message.enabled === true
            if (message.type === 'setKidMode' && probe.holdAcknowledgement) return
            if (['hello', 'playState', 'setKidMode'].includes(String(message.type)))
              queueMicrotask(() =>
                probe.deliver({
                  version: 1,
                  type: 'state',
                  id: message.id,
                  enabled: probe.enabled,
                  status: probe.deny
                    ? 'error'
                    : probe.enabled
                      ? probe.playing
                        ? 'active'
                        : 'ready'
                      : 'off',
                  error: probe.deny ? 'Keyboard guard unavailable.' : null,
                  numLockOn: true,
                  capsLockOn: false,
                  scrollLockOn: true,
                }),
              )
          },
        },
      },
    })
    Element.prototype.requestFullscreen = async () => {
      probe.fullscreen++
    }
  })
}

async function pulse(page: Page, sequence: number) {
  await page.evaluate(
    (sequence) =>
      window.desktopProbe.deliver({ version: 1, type: 'play', key: 'GuardedKey', sequence }),
    sequence,
  )
}

test('native Kid Mode starts automatically, plays once per pulse and releases on pause and focus loss', async ({
  page,
}, info) => {
  await plantingView(page)
  await instrumentHost(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect.poll(() => page.evaluate(() => window.desktopProbe.enabled)).toBe(true)
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toContainText(
    'Kids',
  )
  await openParentSettings(page)
  await expect(page.getByRole('switch', { name: 'Kid Mode', exact: true })).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await page.getByRole('button', { name: 'Keyboard details', exact: true }).click()
  await expect(page.getByText('Num Lock is on.', { exact: true })).toBeVisible()
  await expect(page.getByText('Caps Lock is off.', { exact: true })).toBeVisible()
  await expect(page.getByText('Scroll Lock is on.', { exact: true })).toBeVisible()
  await page.screenshot({
    path: `artifacts/windows-parent-${info.project.name}.png`,
    animations: 'disabled',
  })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(true)
  const scene = page.getByRole('group', { name: 'Magic Garden play area' })
  await pulse(page, 1)
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  // A duplicate bridge event and an accidental DOM copy must not double-play.
  await pulse(page, 1)
  for (const key of [
    'NumLock',
    'CapsLock',
    'ScrollLock',
    'F1',
    'F24',
    'Meta',
    'Shift',
    'Control',
    'Alt',
    'Pause',
    'PrintScreen',
    'ContextMenu',
    'BrowserBack',
    'AudioVolumeUp',
  ]) {
    const prevented = await scene.evaluate((element, key) => {
      const down = new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true })
      const up = new KeyboardEvent('keyup', { key, code: key, bubbles: true, cancelable: true })
      element.dispatchEvent(down)
      element.dispatchEvent(up)
      return down.defaultPrevented && up.defaultPrevented
    }, key)
    expect(prevented, key).toBe(true)
  }
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  await scene.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await pulse(page, 2)
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  await page.getByRole('button', { name: 'Keep exploring' }).click()
  await page.evaluate(() =>
    window.desktopProbe.deliver({ version: 1, type: 'suspend', reason: 'focus-lost' }),
  )
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  expect(await page.evaluate(() => window.desktopProbe.fullscreen)).toBe(0)
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull()
})

test('native mode entry reports failure inline, stays in Parents and supports retry', async ({
  page,
}) => {
  await instrumentHost(page)
  await page.goto('/parents')
  await page.evaluate(() => {
    window.desktopProbe.deny = true
  })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('dialog', { name: 'Parent settings' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('Keyboard guard unavailable.')
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await page.evaluate(() => {
    window.desktopProbe.deny = false
  })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Where shall we wander?' })).toBeVisible()
})

test('ordinary browser settings omit the optional Windows prototype', async ({ page }) => {
  await page.goto('/parents')
  await expect(page.getByRole('switch', { name: 'Kid Mode', exact: true })).toHaveCount(0)
  await expect(page.getByRole('switch', { name: 'Gentle sounds' })).toBeVisible()
})

test('Parents waits for native confirmation before resuming, even after switching tabs', async ({
  page,
}) => {
  await instrumentHost(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const parents = await openParentSettings(page)
  await page.evaluate(() => {
    window.desktopProbe.holdAcknowledgement = true
  })
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeDisabled()
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await page.getByRole('tab', { name: 'Guide', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeInViewport()
  await page.evaluate(() => {
    const request = [...window.desktopProbe.messages]
      .reverse()
      .find((message) => message.type === 'setKidMode')
    window.desktopProbe.deliver({
      version: 1,
      type: 'state',
      id: request?.id,
      enabled: true,
      status: 'ready',
    })
  })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(true)
})

test('closing Parents during mode entry cancels resume even if Windows confirms later', async ({
  page,
}) => {
  await instrumentHost(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const parents = await openParentSettings(page)
  await page.evaluate(() => {
    window.desktopProbe.holdAcknowledgement = true
  })
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Our worlds', exact: true })).toBeFocused()
  await page.evaluate(() => {
    const request = [...window.desktopProbe.messages]
      .reverse()
      .find((message) => message.type === 'setKidMode')
    window.desktopProbe.deliver({
      version: 1,
      type: 'state',
      id: request?.id,
      enabled: true,
      status: 'ready',
    })
  })
  await expect(page.getByRole('button', { name: 'Keep exploring', exact: true })).toBeVisible()
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await expect(
    page.getByRole('group', { name: 'Magic Garden play area', includeHidden: true }),
  ).toHaveAttribute('inert', '')
})

test('missing Windows confirmation never starts Kids or navigates away', async ({ page }) => {
  await instrumentHost(page)
  await page.clock.install()
  await page.goto('/parents')
  await page.evaluate(() => {
    window.desktopProbe.holdAcknowledgement = true
  })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeDisabled()
  await page.clock.runFor(2600)
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeEnabled()
  await expect(page.getByRole('alert')).toContainText('did not confirm')
  await expect(page.getByRole('dialog', { name: 'Parent settings' })).toBeVisible()
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
})

test('browser Back cancels a pending mode handoff without reopening Parents', async ({ page }) => {
  await instrumentHost(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const parents = await openParentSettings(page)
  await page.evaluate(() => {
    window.desktopProbe.holdAcknowledgement = true
  })
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeDisabled()
  await page.goBack()
  await page.evaluate(() => {
    const request = [...window.desktopProbe.messages]
      .reverse()
      .find((message) => message.type === 'setKidMode')
    window.desktopProbe.deliver({
      version: 1,
      type: 'state',
      id: request?.id,
      enabled: true,
      status: 'ready',
    })
  })
  await expect(page.getByRole('button', { name: 'Keep exploring', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/play\/garden$/)
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
})

test('native Parents hides redundant fullscreen and gives Windows-specific guidance', async ({
  page,
}) => {
  await instrumentHost(page)
  await page.goto('/parents')
  await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toHaveCount(0)
  await expect(
    page.getByText('This app window already fills the screen.', { exact: true }),
  ).toBeAttached()
  await expect(page.getByRole('button', { name: 'Keyboard details', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await page.getByRole('tab', { name: 'Guide', exact: true }).click()
  await expect(page.getByText(/You are using the Windows app/)).toBeVisible()
  await expect(page.getByText(/Switching to Kids automatically/)).toBeVisible()
  await expect(page.getByText(/use your browser’s install option/)).toHaveCount(0)
})

test('native Kid Mode retains shape movement, focused controls and contextual Escape', async ({
  page,
}) => {
  await instrumentHost(page)
  await page.clock.install()
  await page.goto('/play/shapes')
  await page.getByRole('button', { name: "Let's play" }).click()
  const parents = await openParentSettings(page)
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(parents).toHaveCount(0)
  await expect(page).toHaveURL('/play/shapes')
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(true)
  await page.clock.runFor(250)
  await page.getByRole('button', { name: 'Add circle', exact: true }).click()
  const shape = page.getByRole('button', { name: 'Circle shape 1', exact: true })
  const initial = await shape.getAttribute('style')
  await page.clock.runFor(250)
  await shape.press('Enter')
  await expect(shape).toHaveAttribute('aria-pressed', 'true')
  await shape.press('ArrowRight')
  expect(await shape.getAttribute('style')).not.toBe(initial)
  await shape.press('Escape')
  await expect(shape).toHaveAttribute('style', initial ?? '')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toHaveCount(0)
  const sound = page.getByRole('button', { name: 'Mute sound', exact: true })
  await sound.focus()
  await sound.press('Enter')
  const muted = page.getByRole('button', { name: 'Unmute sound', exact: true })
  await expect(muted).toBeFocused()
  await muted.press('Tab')
  await expect(page.getByRole('button', { name: 'Pause play' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(true)
})

test('Escape resume keeps native confirmation and failure handling', async ({ page }) => {
  await instrumentHost(page)
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring', exact: true })).toBeVisible()
  await page.evaluate(() => {
    window.desktopProbe.deny = true
  })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('alert')).toHaveText('Keyboard guard unavailable.')
  expect(await page.evaluate(() => window.desktopProbe.playing)).toBe(false)
  await page.evaluate(() => {
    window.desktopProbe.deny = false
  })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => window.desktopProbe.playing)).toBe(true)
})
