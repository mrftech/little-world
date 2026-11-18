import { test, expect, type Locator, type Page } from '@playwright/test'

async function expectCapAlignment(button: Locator) {
  const alignment = await button.evaluate((element) => {
    const icon = element.querySelector('.hold-button-symbol, :scope > svg')
    const label = element.querySelector<HTMLElement>('.ui-control-label')
    if (!icon) throw new Error('Expected an icon control')
    const iconBounds = icon.getBoundingClientRect()
    const iconCenter = iconBounds.y + iconBounds.height / 2
    if (!label || !label.getClientRects().length) {
      const buttonBounds = element.getBoundingClientRect()
      return { offset: iconCenter - buttonBounds.y - buttonBounds.height / 2, label: 'icon only' }
    }
    // An inline zero-height box exposes the rendered baseline without assuming
    // the font's line-box metrics or the component's trimming implementation.
    const baseline = document.createElement('span')
    baseline.style.cssText =
      'display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline;'
    label.append(baseline)
    const style = getComputedStyle(label)
    const context = document.createElement('canvas').getContext('2d')
    if (!context) throw new Error('Text measurement unavailable')
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const capHeight = context.measureText('H').actualBoundingBoxAscent
    const capCenter = baseline.getBoundingClientRect().top - capHeight / 2
    baseline.remove()
    return { offset: iconCenter - capCenter, label: label.textContent?.trim() }
  })
  expect(Math.abs(alignment.offset), JSON.stringify(alignment)).toBeLessThan(1)
}

async function loadReadingFont(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.load('700 22px "LittleWorld Reading"')
  })
}

test('icon controls align with visible capital letters at both sizes, zoom, and fallback', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Resizable alignment review', 'NotAllowedError'))
  })
  await page.goto('/')
  await loadReadingFont(page)
  const parents = page.getByRole('button', { name: 'Kids / Parents', exact: true })
  const start = page.getByRole('button', { name: "Let's play" })
  for (const mode of ['native', 'fallback']) {
    if (mode === 'fallback') {
      const removed = await page.evaluate(() => {
        let removed = 0
        for (const sheet of document.styleSheets) {
          for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
            const rule = sheet.cssRules[i]
            if (
              rule instanceof CSSSupportsRule &&
              rule.conditionText.includes('text-box-trim') &&
              rule.conditionText.includes('text-box-edge')
            ) {
              sheet.deleteRule(i)
              removed++
            }
          }
        }
        return removed
      })
      expect(removed).toBe(1)
    }
    for (const zoom of ['100%', '200%']) {
      await page.evaluate((value) => {
        document.documentElement.style.fontSize = value
      }, zoom)
      await expectCapAlignment(parents)
      await expectCapAlignment(start)
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
  }
  await page.reload()
  await loadReadingFont(page)
  await parents.screenshot({ path: `artifacts/alignment-${testInfo.project.name}-parents.png` })
  await start.screenshot({ path: `artifacts/alignment-${testInfo.project.name}-start.png` })
  await start.click()
  await page.getByRole('button', { name: /Animal Discovery/ }).click()
  await expectCapAlignment(page.getByRole('button', { name: 'Choose another world' }))
  await expectCapAlignment(page.getByRole('button', { name: 'Kids / Parents', exact: true }))
  await expectCapAlignment(page.getByRole('button', { name: 'Pause play' }))
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expectCapAlignment(page.getByRole('button', { name: 'Kids / Parents', exact: true }))
})
