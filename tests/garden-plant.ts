import type { Page } from '@playwright/test'

/** The Garden opens in Together by default; these tests exercise the Plant view
 * (tap or press anywhere to plant), so they start with it chosen. */
export async function plantingView(page: Page) {
  await page.addInitScript(() => {
    try {
      const key = 'littleworld.preferences.v1'
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, gardenView: 'plant' }))
    } catch {
      /* storage unavailable: the test shows the default */
    }
  })
}
