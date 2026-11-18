import { test, expect } from '@playwright/test'

test('separate Escape presses pause and resume every world; held repeats never toggle', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new DOMException('Windowed Escape check', 'NotAllowedError'))
  })
  for (const world of ['garden', 'animals', 'shapes']) {
    await page.goto(`/play/${world}`)
    await page.getByRole('button', { name: "Let's play" }).click()
    const scene = page.getByRole('group', { name: /play area/ })
    await expect(scene).toBeFocused()
    await page.keyboard.down('Escape')
    const keep = page.getByRole('button', { name: 'Keep exploring', exact: true })
    await expect(keep).toBeFocused()
    await expect(keep).toHaveAttribute('aria-keyshortcuts', 'Escape')
    await page.keyboard.down('Escape')
    await page.keyboard.down('Escape')
    await expect(keep).toBeVisible()
    await page.keyboard.up('Escape')
    await page.mouse.click(2, 2)
    await expect(keep).toBeVisible()
    await page.keyboard.down('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(scene).toBeFocused()
    await page.keyboard.down('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.keyboard.up('Escape')
    await page.keyboard.press('Escape')
    await expect(keep).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})
