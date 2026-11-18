import { expect, type Page } from '@playwright/test'

export async function expectParentSettingsReady(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Parent settings', exact: true })
  await expect(page).toHaveURL(/\/parents$/)
  await expect(dialog).toBeVisible()
  // Route activation and dialog focus happen after the opening key event.
  // Wait before sending Escape or activating the identically named mode control.
  await expect(dialog.getByRole('heading', { name: 'Parent settings', exact: true })).toBeFocused()
  return dialog
}

export async function openParentSettings(page: Page) {
  await page
    .locator('.mode-control[data-mode="kids"]')
    .getByRole('button', { name: 'Kids / Parents', exact: true })
    .press('Enter')
  return expectParentSettingsReady(page)
}
