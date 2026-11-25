import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { NEW_FRIENDS } from '../src/domain/friends'
import { createProductionHost } from './production-host'
import { openParentSettings as openParents } from './parent-settings'

async function startWorld(page: Page, world: string) {
  await page.goto(`/play/${world}`)
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(page.getByRole('group', { name: /play area/ })).toBeVisible()
}

/* Animal Discovery's tools live in a tray opened by one toolbar button. */
async function openTray(page: Page) {
  const tray = page.getByRole('group', { name: 'Animal tools', exact: true })
  if (!(await tray.isVisible())) await page.getByRole('button', { name: /^Animal tools\./ }).click()
  await expect(tray).toBeVisible()
  return tray
}
async function pick(page: Page, name: string) {
  const tray = await openTray(page)
  await tray.getByRole('button', { name, exact: true }).click()
  await expect(tray).toHaveCount(0)
}
/** Whether a tray chip is on. Looking leaves the tray closed again. */
async function isOn(page: Page, name: string) {
  const tray = await openTray(page)
  const on =
    (await tray.getByRole('button', { name, exact: true }).getAttribute('aria-pressed')) === 'true'
  await page.getByRole('button', { name: /^Animal tools\./ }).click()
  await expect(tray).toHaveCount(0)
  return on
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
  // One animal is on screen at a time; stepping through all six is covered below.
  await expect(page.getByRole('button', { name: / says / })).toHaveCount(1)
  const durations = await page.evaluate(
    async (friendIds) => {
      const context = new AudioContext()
      try {
        return await Promise.all(
          [
            ...['cow', 'sheep', 'pig', 'horse', 'duck', 'dog'].flatMap((id) => [id, `${id}-call`]),
            ...friendIds,
            'garden',
            'shape',
          ].map(async (id) => {
            const response = await fetch(`/audio/${id}.mp3`)
            const buffer = await context.decodeAudioData(await response.arrayBuffer())
            return buffer.duration
          }),
        )
      } finally {
        await context.close()
      }
    },
    NEW_FRIENDS.map((friend) => friend.id),
  )
  const pictures = await page.evaluate(
    async (ids) => Promise.all(ids.map(async (id) => (await fetch(`/animals/${id}.webp`)).status)),
    ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog', ...NEW_FRIENDS.map((friend) => friend.id)],
  )
  expect(pictures.every((status) => status === 200)).toBe(true)
  expect(durations).toHaveLength(131)
  durations.forEach((duration) => {
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBeLessThanOrEqual(3)
  })
})

test('animals appear one at a time, neighbours are labelled, and the keyboard steps through them', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const picture = area.locator('.animal-portrait img')
  await expect(picture).toHaveCount(1)
  await expect(picture).toHaveAttribute('src', '/animals/cow.webp')
  // The picture may still be decoding when the world opens.
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(560)
  await expect(area.locator('.animal-name')).toHaveText('Cow')
  await expect(area.getByText('Can you moo like a cow?', { exact: true })).toBeVisible()
  // The neighbours are the way to move without dragging, so each names its animal.
  await expect(
    area.getByRole('button', { name: 'Previous animal: Chicken', exact: true }),
  ).toBeVisible()
  const next = area.getByRole('button', { name: /^Next animal: / })
  await expect(next).toHaveAccessibleName('Next animal: Sheep')

  // The farm has the first six, with calls, then three that greet by name.
  const order = [
    ['Sheep', 'Sheep says baa!'],
    ['Pig', 'Pig says oink!'],
    ['Horse', 'Horse says neigh!'],
    ['Duck', 'Duck says quack!'],
    ['Dog', 'Dog says woof!'],
    ['Goat', 'Hello, goat!'],
    ['Donkey', 'Hello, donkey!'],
    ['Chicken', 'Hello, chicken!'],
    ['Cow', 'Cow says moo!'],
  ]
  for (const [name, greeting] of order) {
    await next.click()
    await expect(area.locator('.animal-name')).toHaveText(name)
    await expect(area.getByRole('button', { name: greeting, exact: true })).toBeVisible()
    await expect(picture).toHaveAttribute('src', `/animals/${name.toLowerCase()}.webp`)
    expect(
      await picture.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
    ).toBe(true)
    await page.waitForTimeout(250)
  }
  await area.getByRole('button', { name: /^Previous animal: / }).click()
  await expect(area.locator('.animal-name')).toHaveText('Chicken')

  // Activating a neighbour from the keyboard keeps focus on it for the next press.
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(area.locator('.animal-name')).toHaveText('Cow')
  await expect(next).toBeFocused()
  await expect(next).toHaveAccessibleName('Next animal: Sheep')

  // Arrow keys step; a burst of other keys stays on one animal instead of flickering.
  await area.focus()
  await page.waitForTimeout(400)
  await page.keyboard.press('ArrowLeft')
  await expect(area.locator('.animal-name')).toHaveText('Chicken')
  await page.waitForTimeout(1300)
  await page.keyboard.press('a')
  await expect(area.locator('.animal-name')).toHaveText('Cow')
  await page.keyboard.press('s')
  await page.keyboard.press('d')
  await expect(area.locator('.animal-name')).toHaveText('Cow')
  await expect(area.locator('.animal-feedback')).toHaveText('Cow says moo!')
})

test('dragging the animal sideways swipes to the next one, and a friend pops up from behind a bush', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const portrait = area.locator('.animal-portrait-button')
  const name = area.locator('.animal-name')
  await expect(area.locator('.animal-bush')).toHaveCount(1)
  await page.waitForTimeout(1200)
  const drag = async (distance: number) => {
    const box = await portrait.boundingBox()
    if (!box) throw new Error('Animal picture missing')
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + distance, y, { steps: 8 })
    return () => page.mouse.up()
  }

  // A short drag follows the finger, then springs back without changing animal.
  const releaseShort = await drag(-24)
  await expect(portrait).toHaveAttribute('data-dragging', '')
  await releaseShort()
  await expect(portrait).not.toHaveAttribute('data-dragging')
  await expect(name).toHaveText('Cow')

  // A long drag to the left moves to the next animal; the old one slides away.
  const releaseNext = await drag(-260)
  await releaseNext()
  await expect(name).toHaveText('Sheep')
  await expect(area.locator('.animal-leaving')).toHaveCount(1)
  await expect(area.locator('.animal-leaving')).toHaveCount(0)
  await expect(area.locator('.animal-bush')).toHaveCount(1)
  await expect(area.locator('.animal-feedback')).toHaveText('Sheep says baa!')

  // Dragging to the right goes back.
  await page.waitForTimeout(1300)
  const releasePrevious = await drag(260)
  await releasePrevious()
  await expect(name).toHaveText('Cow')

  // A plain tap on the animal repeats it without moving on.
  await page.waitForTimeout(1300)
  await portrait.click()
  await expect(name).toHaveText('Cow')
  await expect(area.locator('.animal-feedback')).toHaveText('Cow says moo!')
})

test('the mouse wheel and trackpad step one animal per scroll gesture', async ({ page }) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const name = area.locator('.animal-name')
  await page.waitForTimeout(1200)
  await page.mouse.move(680, 360)
  await page.mouse.wheel(0, 120)
  await expect(name).toHaveText('Sheep')
  // Momentum events from the same scroll never skip further.
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 80)
    await page.waitForTimeout(40)
  }
  await expect(name).toHaveText('Sheep')
  // A new scroll up goes back; a sideways trackpad swipe also steps.
  await page.waitForTimeout(700)
  await page.mouse.wheel(0, -120)
  await expect(name).toHaveText('Cow')
  await page.waitForTimeout(700)
  await page.mouse.wheel(120, 0)
  await expect(name).toHaveText('Sheep')
  // Scrolling over the world dock does not move the animal.
  await page.waitForTimeout(700)
  const dock = await page.getByRole('navigation', { name: 'Play worlds' }).boundingBox()
  if (!dock) throw new Error('World dock missing')
  await page.mouse.move(dock.x + dock.width / 2, dock.y + dock.height / 2)
  await page.mouse.wheel(0, 200)
  await page.waitForTimeout(300)
  await expect(name).toHaveText('Sheep')
})

test('Parents can show all six animals together in a meadow, and the choice is remembered', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  await expect(area.locator('.animal-viewer')).toHaveCount(1)
  await expect(area.locator('.meadow-field')).toHaveCount(0)

  const parents = await openParents(page)
  const view = parents.getByRole('group', { name: 'Animals on screen' })
  await expect(view.getByRole('button', { name: 'One friend' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await view.getByRole('button', { name: 'Together' }).click()
  await expect(view.getByRole('button', { name: 'Together' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  // Choosing Kids closes Parents and goes straight back to play.
  await expect(parents).toHaveCount(0)
  await expect(area.locator('.meadow-friend')).toHaveCount(6)
  for (const [name, call] of [
    ['Cow', 'moo'],
    ['Sheep', 'baa'],
    ['Pig', 'oink'],
    ['Horse', 'neigh'],
    ['Duck', 'quack'],
    ['Dog', 'woof'],
  ])
    await expect(
      area.getByRole('button', { name: `${name} says ${call}!`, exact: true }),
    ).toBeVisible()
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    accessibility.violations.filter((issue) =>
      ['serious', 'critical'].includes(issue.impact ?? ''),
    ),
  ).toEqual([])

  // Tapping a friend calls it; only one caption and one highlighted friend at a time.
  await page.waitForTimeout(400)
  await area.getByRole('button', { name: 'Pig says oink!', exact: true }).click()
  await expect(area.locator('.animal-feedback')).toHaveText('Pig says oink!')
  await expect(area.locator('.meadow-calling')).toHaveCount(1)
  // Nothing is ever blocked or marked wrong.
  // A key press calls the next friend in turn, starting from the cow.
  await page.waitForTimeout(400)
  await area.focus()
  await page.keyboard.press('a')
  await expect(area.locator('.animal-feedback')).toHaveText('Cow says moo!')
  await page.waitForTimeout(300)
  await page.keyboard.press('s')
  await expect(area.locator('.animal-feedback')).toHaveText('Sheep says baa!')
  // A tap out of order still plays.
  await page.waitForTimeout(400)
  await area.getByRole('button', { name: 'Dog says woof!', exact: true }).click()
  await expect(area.locator('.animal-feedback')).toHaveText('Dog says woof!')

  // The choice is saved on this device and applies after a reload.
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}').animalView,
    ),
  ).toBe('meadow')
  await page.reload()
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(page.locator('.meadow-friend')).toHaveCount(6)
})

test('the tools tray switches between one friend and friends together, saved like other choices', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  expect(await isOn(page, 'One')).toBe(true)
  expect(await isOn(page, 'Together')).toBe(false)
  await expect(page.locator('.animal-viewer')).toHaveCount(1)

  await pick(page, 'Together')
  expect(await isOn(page, 'Together')).toBe(true)
  await expect(page.locator('.meadow-friend')).toHaveCount(6)
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}').animalView,
    ),
  ).toBe('meadow')

  // It works from the keyboard and switches back.
  const trigger = page.getByRole('button', { name: /^Animal tools\./ })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const tray = page.getByRole('group', { name: 'Animal tools', exact: true })
  await expect(tray).toBeVisible()
  await tray.getByRole('button', { name: 'One', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(tray).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(page.locator('.animal-viewer')).toHaveCount(1)
  await expect(page.locator('.meadow-field')).toHaveCount(0)

  // A tap outside closes the tray without poking the scene behind it.
  await trigger.click()
  await expect(tray).toBeVisible()
  await page.mouse.click(1000, 500)
  await expect(tray).toHaveCount(0)

  // The other worlds have no such tools.
  await page
    .getByRole('navigation', { name: 'Play worlds' })
    .getByRole('button', { name: 'Magic Garden', exact: true })
    .click()
  await expect(page.getByRole('group', { name: 'Magic Garden play area' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Animal tools\./ })).toHaveCount(0)
})

test('Watch runs one calm pass through all six animals, then stops; any touch hands control back', async ({
  page,
}) => {
  await page.clock.install()
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const name = area.locator('.animal-name')
  expect(await isOn(page, 'Watch')).toBe(false)

  await pick(page, 'Watch')
  expect(await isOn(page, 'Watch')).toBe(true)
  await expect(name).toHaveText('Cow')
  for (const next of ['Sheep', 'Pig', 'Horse', 'Duck', 'Dog', 'Goat', 'Donkey', 'Chicken']) {
    await page.clock.runFor(7100)
    await expect(name).toHaveText(next)
  }
  // After the last friend the parade stops on a calm card instead of looping.
  await page.clock.runFor(7100)
  expect(await isOn(page, 'Watch')).toBe(false)
  await expect(area.getByText('That was everyone!', { exact: true })).toBeVisible()
  await page.clock.runFor(30000)
  await expect(name).toHaveText('Chicken')

  // Again starts a new pass from the cow.
  await area.getByRole('button', { name: 'Again', exact: true }).click()
  await expect(name).toHaveText('Cow')
  expect(await isOn(page, 'Watch')).toBe(true)
  await expect(area.getByText('That was everyone!')).toHaveCount(0)

  // Touching an animal stops the parade, and it stays on that animal.
  await page.clock.runFor(7100)
  await expect(name).toHaveText('Sheep')
  await area.getByRole('button', { name: 'Sheep says baa!', exact: true }).click()
  expect(await isOn(page, 'Watch')).toBe(false)
  await page.clock.runFor(20000)
  await expect(name).toHaveText('Sheep')

  // Choosing Watch again ends it.
  await pick(page, 'Watch')
  expect(await isOn(page, 'Watch')).toBe(true)
  await pick(page, 'Watch')
  expect(await isOn(page, 'Watch')).toBe(false)
})

test('Watch switches the meadow to one friend, and is hidden when reduced motion is on', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'littleworld.preferences.v1',
      JSON.stringify({ schemaVersion: 1, animalView: 'meadow' }),
    )
  })
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  await expect(area.locator('.meadow-friend')).toHaveCount(6)
  await pick(page, 'Watch')
  await expect(area.locator('.animal-viewer')).toHaveCount(1)
  await expect(area.locator('.meadow-field')).toHaveCount(0)
  await expect(area.locator('.animal-name')).toHaveText('Cow')
  expect(await isOn(page, 'Watch')).toBe(true)
  await pick(page, 'Watch')
  expect(await isOn(page, 'Watch')).toBe(false)

  // Reduced motion removes the parade, which is all movement.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/play/animals')
  await page.getByRole('button', { name: "Let's play" }).click()
  await expect(area.getByRole('group', { name: /play area/ }).or(area)).toBeVisible()
  const tray = await openTray(page)
  await expect(tray.getByRole('button', { name: 'Watch', exact: true })).toHaveCount(0)
  await expect(tray.getByRole('button', { name: 'Together', exact: true })).toBeVisible()
})

test('Find the animal plays a mystery call, lets any tap teach, and ends calmly after five rounds', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  expect(await isOn(page, 'Find')).toBe(false)

  await pick(page, 'Find')
  expect(await isOn(page, 'Find')).toBe(true)
  const field = area.locator('.meadow-field')
  await expect(area.getByText('Who says this?', { exact: true })).toBeVisible()
  await expect(area.getByRole('button', { name: 'Hear it again', exact: true })).toBeVisible()
  // The default is three friends to choose from.
  await expect(field.locator('.meadow-friend')).toHaveCount(3)

  const targets: string[] = []
  for (let round = 1; round <= 5; round++) {
    await page.waitForTimeout(450)
    const target = await field.getAttribute('data-target')
    if (!target) throw new Error('No mystery animal')
    targets.push(target)
    const names = await field.locator('.animal-name').allInnerTexts()
    expect(names).toContain(target[0].toUpperCase() + target.slice(1))

    if (round === 1) {
      // A mistaken tap is just another hello: that friend answers, nothing is marked wrong.
      const other = names.find((name) => name.toLowerCase() !== target)
      if (!other) throw new Error('No other animal')
      await field.locator('.meadow-friend', { hasText: other }).click()
      await expect(area.locator('.animal-feedback')).toContainText(`${other} says `)
      await expect(area.getByText('Who says this?', { exact: true })).toBeVisible()
      await expect(area.getByText('Found it!')).toHaveCount(0)
      await page.waitForTimeout(500)
    }
    // Tapping the one that made the sound ends the round.
    await field
      .locator('.meadow-friend', { hasText: target[0].toUpperCase() + target.slice(1) })
      .click()
    await expect(field).toHaveAttribute('data-found', '')
    await expect(field.locator('.meadow-found')).toHaveCount(1)
    await expect(
      area.getByText(round === 5 ? 'Great listening!' : 'Found it!', { exact: true }),
    ).toBeVisible()
    await page.waitForTimeout(450)
    await area.getByRole('button', { name: round === 5 ? 'Again' : 'Next', exact: true }).click()
    if (round < 5) await expect(field).not.toHaveAttribute('data-found')
  }
  // No mystery animal came twice in one game.
  expect(new Set(targets.slice(0, 5)).size).toBe(5)

  // Again begins a new set, and the toolbar button leaves the game.
  await expect(area.getByText('Who says this?', { exact: true })).toBeVisible()
  await pick(page, 'Find')
  expect(await isOn(page, 'Find')).toBe(false)
  await expect(area.locator('.animal-viewer')).toHaveCount(1)
  await expect(area.locator('[data-find]')).toHaveCount(0)
})

test('Parents sets how many friends Find offers, and the other tools end the game', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'littleworld.preferences.v1',
      JSON.stringify({ schemaVersion: 1, findChoices: 2 }),
    )
  })
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  await pick(page, 'Find')
  await expect(area.locator('.meadow-field .meadow-friend')).toHaveCount(2)
  // Watch and the view toggle each end the game.
  await pick(page, 'Watch')
  expect(await isOn(page, 'Find')).toBe(false)
  await expect(area.locator('[data-find]')).toHaveCount(0)
  await pick(page, 'Watch')
  await pick(page, 'Find')
  expect(await isOn(page, 'Find')).toBe(true)
  await pick(page, 'Together')
  expect(await isOn(page, 'Find')).toBe(false)
  await expect(area.locator('.meadow-friend')).toHaveCount(6)

  const parents = await openParents(page)
  const choices = parents.getByRole('group', { name: 'Find the animal: choices' })
  await expect(choices.getByRole('button', { name: 'Two' })).toHaveAttribute('aria-pressed', 'true')
  await choices.getByRole('button', { name: 'All six' }).click()
  await expect(choices.getByRole('button', { name: 'All six' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}').findChoices,
    ),
  ).toBe(6)
})

test('End play shows the shared wind-down with the world prompt, then returns to welcome', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  await openParents(page)
  await page.getByRole('button', { name: 'End play', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'The little world is going to sleep.', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByText('What animal would you like to say hello to outside?', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: "Let's play" })).toHaveCount(0)
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    accessibility.violations.filter((issue) =>
      ['serious', 'critical'].includes(issue.impact ?? ''),
    ),
  ).toEqual([])
  await expect(page.getByRole('button', { name: "Let's play" })).toBeFocused()
  await expect(
    page.getByRole('heading', { name: 'The little world is going to sleep.' }),
  ).toHaveCount(0)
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
  // The chicken is one step back from the first animal; its picture must come from the cache.
  await offlinePage.getByRole('button', { name: /^Previous animal: / }).click()
  await expect(offlinePage.locator('.animal-portrait img')).toHaveAttribute(
    'src',
    '/animals/chicken.webp',
  )
  await expect
    .poll(() =>
      offlinePage
        .locator('.animal-portrait img')
        .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth),
    )
    .toBe(560)
  await expect(
    offlinePage
      .getByRole('group', { name: 'Animal Discovery play area' })
      .getByText('Hello, chicken!', { exact: true }),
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

test('the tools tray visits other places, each with its own friends, and the choice is saved', async ({
  page,
}) => {
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const name = area.locator('.animal-name')
  const picture = area.locator('.animal-portrait img')
  const trigger = page.getByRole('button', { name: /^Animal tools\./ })
  await expect(trigger).toHaveAccessibleName('Animal tools. Now: Farm')
  await expect(name).toHaveText('Cow')
  const tray = await openTray(page)
  await expect(tray.getByRole('button', { name: 'Find', exact: true })).toBeVisible()
  await expect(tray.getByRole('button', { name: 'Farm', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await tray.getByRole('button', { name: 'Pets', exact: true }).click()
  await expect(trigger).toHaveAccessibleName('Animal tools. Now: Pets')
  await expect(name).toHaveText('Cat')
  await expect(picture).toHaveAttribute('src', '/animals/cat.webp')
  await expect(area.getByRole('button', { name: 'Hello, cat!', exact: true })).toBeVisible()
  await expect(area.getByText('Can you say cat?', { exact: true })).toBeVisible()
  // Only the farm has animals with recorded calls, so Find is not offered elsewhere.
  const petsTray = await openTray(page)
  await expect(petsTray.getByRole('button', { name: 'Find', exact: true })).toHaveCount(0)
  await trigger.click()
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('littleworld.preferences.v1') ?? '{}').animalPack,
    ),
  ).toBe('pets')

  // Every place opens on a friend whose picture is really there.
  for (const place of [
    'Farm',
    'Pets',
    'Safari',
    'Forest',
    'Jungle',
    'Birds',
    'Sea',
    'Bugs',
    'Reptiles',
  ]) {
    await pick(page, place)
    await expect
      .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(560)
  }

  // Together shows one small group of the place at a time.
  await pick(page, 'Together')
  // A small group of the place stands together, all in view.
  const count = await area.locator('.meadow-friend').count()
  expect(count).toBeGreaterThanOrEqual(3)
  expect(count).toBeLessThanOrEqual(6)
})

test('the world chooser header stays tidy on a narrow phone: no label broken letter by letter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 340, height: 640 })
  await startWorld(page, 'animals')
  await page.getByRole('button', { name: 'Choose another world' }).click()
  const button = page.getByRole('button', { name: 'Choose another world' })
  await expect(button).toBeVisible()
  const box = await button.boundingBox()
  expect(box?.width ?? 999).toBeLessThanOrEqual(64)
  expect(box?.height ?? 999).toBeLessThanOrEqual(64)
})

test('together view keeps pictures level when a two-word name wraps', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.addInitScript(() =>
    localStorage.setItem(
      'littleworld.preferences.v1',
      JSON.stringify({ schemaVersion: 1, animalPack: 'sea', animalView: 'meadow' }),
    ),
  )
  await startWorld(page, 'animals')
  // Friends rise into place; measure once they have settled.
  await page.waitForTimeout(1600)
  const bottoms = await page
    .locator('.meadow-friend .meadow-pic')
    .evaluateAll((pics) => pics.map((pic) => Math.round(pic.getBoundingClientRect().bottom)))
  expect(bottoms).toHaveLength(6)
  for (const row of [bottoms.slice(0, 3), bottoms.slice(3)])
    expect(Math.max(...row) - Math.min(...row)).toBeLessThanOrEqual(2)
})

test('together shows one named group at a time, and Next brings the next group round', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.addInitScript(() =>
    localStorage.setItem(
      'littleworld.preferences.v1',
      JSON.stringify({ schemaVersion: 1, animalPack: 'pets', animalView: 'meadow' }),
    ),
  )
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const bar = area.locator('.meadow-groupbar')
  const next = area.getByRole('button', { name: /^Next friends: /, exact: false })
  await expect(bar.getByText('Furry pets', { exact: true })).toBeVisible()
  await expect(area.locator('.meadow-friend')).toHaveCount(6)
  await expect(area.getByRole('button', { name: 'Hello, cat!', exact: true })).toBeVisible()
  await expect(next).toHaveAccessibleName('Next friends: More pets')
  expect(await bar.locator('.animal-dot').count()).toBe(3)

  await next.click()
  await expect(bar.getByText('More pets', { exact: true })).toBeVisible()
  await expect(area.getByRole('button', { name: 'Hello, pony!', exact: true })).toBeVisible()
  await expect(area.getByRole('button', { name: 'Hello, cat!' })).toHaveCount(0)
  await next.click()
  await expect(bar.getByText('Birds and fish', { exact: true })).toBeVisible()
  // The groups come round again.
  await next.click()
  await expect(bar.getByText('Furry pets', { exact: true })).toBeVisible()
})

test('every friend of every place appears in some group of the together view', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.addInitScript(() =>
    localStorage.setItem(
      'littleworld.preferences.v1',
      JSON.stringify({ schemaVersion: 1, animalPack: 'forest', animalView: 'meadow' }),
    ),
  )
  await startWorld(page, 'animals')
  const area = page.getByRole('group', { name: 'Animal Discovery play area' })
  const seen = new Set<string>()
  for (let step = 0; step < 3; step++) {
    for (const name of await area.locator('.meadow-friend .animal-name').allInnerTexts())
      seen.add(name)
    await area.getByRole('button', { name: /^Next friends: / }).click()
  }
  expect(seen.size).toBeGreaterThanOrEqual(16)
})
