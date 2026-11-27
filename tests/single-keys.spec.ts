import { test, expect, type Locator } from '@playwright/test'
import { plantingView } from './garden-plant'

async function dispatchKey(target: Locator, key: string, flags: Record<string, boolean> = {}) {
  return target.evaluate(
    (element, { key, flags }) => {
      const options = { key, code: key, bubbles: true, cancelable: true, ...flags }
      const down = new KeyboardEvent('keydown', options)
      const up = new KeyboardEvent('keyup', options)
      element.dispatchEvent(down)
      element.dispatchEvent(up)
      return { down: down.defaultPrevented, up: up.defaultPrevented }
    },
    { key, flags },
  )
}

test('single named keys produce bounded play and suppress defaults even without Keyboard Lock', async ({
  page,
}) => {
  await plantingView(page)
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed fallback', 'NotAllowedError'))
    Object.defineProperty(navigator, 'keyboard', { value: undefined })
  })
  await page.clock.install()
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const scene = page.getByRole('group', { name: 'Magic Garden play area' })
  await expect(scene).toBeVisible()
  const keys = [
    ...Array.from({ length: 24 }, (_, i) => `F${i + 1}`),
    'Pause',
    'ScrollLock',
    'CapsLock',
    'NumLock',
    'PrintScreen',
    'ContextMenu',
    'Insert',
    'Delete',
    'Backspace',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Tab',
    'Enter',
    ' ',
    '7',
    'a',
  ]
  let count = 0
  for (const key of keys) {
    await page.clock.runFor(220)
    expect(await dispatchKey(scene, key), key).toEqual({ down: true, up: true })
    count++
    await expect(scene.getByRole('button', { name: new RegExp(` ${count}$`) })).toHaveCount(1)
  }
  await expect(scene.getByRole('button')).toHaveCount(24)
  const current = count
  await page.clock.runFor(1000)
  expect(await dispatchKey(scene, 'F1', { repeat: true })).toEqual({ down: true, up: true })
  for (const [key, flag] of [
    ['F1', 'ctrlKey'],
    ['F2', 'altKey'],
    ['a', 'metaKey'],
    ['F3', 'shiftKey'],
  ])
    expect(await dispatchKey(scene, key, { [flag]: true })).toEqual({ down: false, up: false })
  for (const key of ['Dead', 'Process', 'Unidentified'])
    expect(await dispatchKey(scene, key)).toEqual({ down: false, up: false })
  await expect(scene.getByRole('button', { name: new RegExp(` ${current + 1}$`) })).toHaveCount(0)
})

test('single keys work across worlds and focused controls; pause and parent UI retain normal keys', async ({
  page,
}) => {
  await plantingView(page)
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed fallback', 'NotAllowedError'))
  })
  await page.clock.install()
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  const sound = page.getByRole('button', { name: 'Mute sound', exact: true })
  await sound.focus()
  expect(await dispatchKey(sound, 'F2')).toEqual({ down: true, up: true })
  await expect(page.locator('.garden-plant')).toHaveCount(1)
  await sound.press('Enter')
  await expect(page.getByRole('button', { name: 'Unmute sound', exact: true })).toBeFocused()
  await expect(page.locator('.garden-plant')).toHaveCount(1)

  await page.getByRole('button', { name: 'Pause play' }).click()
  const resume = page.getByRole('button', { name: 'Keep exploring' })
  expect(await dispatchKey(resume, 'F2')).toEqual({ down: false, up: false })
  await resume.press('Tab')
  expect(await page.getByRole('dialog').evaluate((el) => el.contains(document.activeElement))).toBe(
    true,
  )
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  const slider = page.getByRole('slider', { name: 'Sound level', exact: true })
  await slider.press('Home')
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuenow', '1')
  const parentHeading = page.getByRole('heading', { name: 'Parent settings', exact: true })
  expect(await dispatchKey(parentHeading, 'F2')).toEqual({ down: false, up: false })
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')

  const dock = page.getByRole('navigation', { name: 'Play worlds' })
  await dock.getByRole('button', { name: 'Animal Discovery', exact: true }).click()
  const cow = page.getByRole('button', { name: 'Hello, cow!', exact: true })
  await page.clock.runFor(500)
  await cow.focus()
  expect(await dispatchKey(cow, 'Pause')).toEqual({ down: true, up: true })
  await expect(page.locator('.animal-feedback')).toBeVisible()
  await expect(page.locator('.animal-feedback')).toContainText('Hello, ')
  await dock.getByRole('button', { name: 'Shape Playground', exact: true }).click()
  const shapes = page.getByRole('group', { name: 'Shape Playground play area' })
  await page.clock.runFor(500)
  expect(await dispatchKey(shapes, 'ScrollLock')).toEqual({ down: true, up: true })
  await expect(shapes.getByRole('button')).toHaveCount(5)
  await dock.getByRole('button', { name: 'Magic Garden', exact: true }).click()
  await page.clock.runFor(500)
  const garden = page.getByRole('group', { name: 'Magic Garden play area' })
  await expect(garden.getByRole('button')).toHaveCount(0)
  await dispatchKey(garden, 'F1')
  await expect(garden.getByRole('button')).toHaveCount(1)
  await garden.press('Escape')
  await expect(resume).toBeVisible()
})

test('browser-delivered F keys do not refresh, move focus to browser UI or leave fullscreen during play', async ({
  page,
}) => {
  await plantingView(page)
  await page.clock.install()
  await page.goto('/play/garden')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true)
  const scene = page.getByRole('group', { name: 'Magic Garden play area' })
  let count = 0
  for (const key of ['F1', 'F2', 'F5', 'F6', 'F10', 'F11', 'F12', 'Pause', 'ScrollLock']) {
    await page.clock.runFor(250)
    await scene.press(key)
    await expect(scene.getByRole('button')).toHaveCount(++count)
    await expect(scene).toBeFocused()
    expect(await page.evaluate(() => !!document.fullscreenElement), key).toBe(true)
  }
  await scene.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
})
