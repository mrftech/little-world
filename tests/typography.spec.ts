import { test, expect, type Page } from '@playwright/test'

async function loadFonts(page: Page) {
  return page.evaluate(async () => {
    const descriptions = [
      '400 18px "LittleWorld Reading"',
      '700 24px "LittleWorld Reading"',
      '700 32px Nunito',
      '800 48px Nunito',
    ]
    const fonts = await Promise.all(
      descriptions.map((description) =>
        document.fonts.load(description, 'Cow Sheep a g I l 1 café'),
      ),
    )
    return fonts.map((faces) => faces.length)
  })
}

test('pinned local fonts load, semantic roles match, and child words remain large', async ({
  page,
}, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Resizable typography review', 'NotAllowedError'))
  })
  await page.goto('/')
  expect(await loadFonts(page)).toEqual([1, 1, 1, 1])
  const headline = page.getByRole('heading', { name: 'Big discoveries. Little hands.' })
  expect(await headline.evaluate((element) => getComputedStyle(element).fontFamily)).toContain(
    'Nunito',
  )
  expect(await page.locator('body').evaluate((element) => getComputedStyle(element).fontSize)).toBe(
    '18px',
  )
  await page.screenshot({
    path: `artifacts/typography-${testInfo.project.name}-welcome.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('button', { name: /Animal Discovery/ }).click()
  const dock = await page.getByRole('navigation', { name: 'Play worlds' }).boundingBox()
  if (!dock) throw new Error('World dock missing')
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
  for (const label of await page.locator('.animal-name').all()) {
    const box = await label.boundingBox()
    if (!box) throw new Error('Animal word missing')
    expect(box.y + box.height).toBeLessThan(dock.y - 8)
    const style = await label.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        family: style.fontFamily,
        size: parseFloat(style.fontSize),
        weight: style.fontWeight,
      }
    })
    expect(style.family).toContain('LittleWorld Reading')
    expect(style.size).toBeGreaterThanOrEqual(24)
    expect(style.weight).toBe('700')
  }
  await page.getByRole('button', { name: 'Cow says moo!', exact: true }).click()
  await expect(
    page
      .getByRole('group', { name: 'Animal Discovery play area' })
      .getByText('Cow says moo!', { exact: true }),
  ).toBeVisible()
  await page.screenshot({ path: `artifacts/typography-${testInfo.project.name}-animals.png` })
  const requests = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((name) => name.includes('.woff2')),
  )
  expect(new Set(requests).size).toBe(3)
  expect(requests.every((url) => url.startsWith('http://127.0.0.1:5174/fonts/'))).toBe(true)
  expect(errors).toEqual([])
})

test('caregiver text reflows at 320px with doubled text and spacing overrides', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/parents')
  await loadFonts(page)
  await page.addStyleTag({
    content:
      'html { font-size: 200% !important; } * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }',
  })
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  // Enlarged headers must not collapse the settings panel to zero height.
  const sounds = page.getByRole('switch', { name: 'Gentle sounds', exact: true })
  await sounds.click()
  await expect(sounds).not.toBeChecked()
  const dialog = page.getByRole('dialog')
  for (const guide of [false, true]) {
    if (guide) await page.getByRole('tab', { name: 'Guide' }).click()
    const overflow = await dialog.evaluate((element) => {
      const candidates = [element, ...element.querySelectorAll('h2,h3,p,label,button,a,input')]
      return candidates
        .filter(
          (node) =>
            node instanceof HTMLElement &&
            !node.classList.contains('sr-only') &&
            node.clientWidth > 0 &&
            node.scrollWidth > node.clientWidth + 2,
        )
        .map((node) => ({
          text: node.textContent?.trim().slice(0, 80),
          width: node.clientWidth,
          content: node.scrollWidth,
        }))
    })
    const outside = await dialog.evaluate((element) => {
      const bounds = element.getBoundingClientRect()
      return [...element.querySelectorAll('*')]
        .map((node) => ({ node, rect: node.getBoundingClientRect() }))
        .filter(
          ({ rect }) =>
            rect.width > 2 && (rect.right > bounds.right + 1 || rect.left < bounds.left - 1),
        )
        .map(({ node, rect }) => ({
          tag: node.tagName,
          class: node.getAttribute('class'),
          width: rect.width,
          left: rect.left,
          right: rect.right,
        }))
    })
    expect(overflow, JSON.stringify(outside)).toEqual([])
    await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeAttached()
  }
  await page.screenshot({ path: `artifacts/typography-${testInfo.project.name}-text-spacing.png` })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible()
  const pageLayout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }))
  expect(pageLayout.width).toBeLessThanOrEqual(pageLayout.viewport)
  const clippedReading = await page
    .locator('main')
    .evaluateAll((mains) =>
      mains.flatMap((main) =>
        [...main.querySelectorAll('h1,h2,h3,p')]
          .filter(
            (node) =>
              node instanceof HTMLElement &&
              node.clientWidth > 1 &&
              node.scrollWidth > node.clientWidth + 2,
          )
          .map((node) => node.textContent?.trim()),
      ),
    )
  expect(clippedReading).toEqual([])
})

test('missing webfonts leave readable controls and usable play', async ({ page }) => {
  await page.route('**/fonts/*.woff2', (route) => route.abort())
  await page.goto('/play/animals')
  await expect(page.getByRole('heading', { name: 'Big discoveries. Little hands.' })).toBeVisible()
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('button', { name: 'Cow says moo!', exact: true }).click()
  await expect(
    page
      .getByRole('group', { name: 'Animal Discovery play area' })
      .getByText('Cow says moo!', { exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(page.getByRole('switch', { name: 'Gentle sounds' })).toBeVisible()
})
