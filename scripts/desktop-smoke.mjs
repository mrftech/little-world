import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, expect } from '@playwright/test'

// Exercises the real WebView2 host. CDP input stays inside the web document:
// this does not inject Windows keys or certify the physical Num Lock state.
const root = resolve(import.meta.dirname, '..')
const output = resolve(root, 'artifacts/desktop/win-x64')
const exe = resolve(output, 'LittleWorld.exe')
if (process.platform !== 'win32' || !existsSync(exe))
  throw new Error('Build the Windows prototype with pnpm run desktop:build first.')
const listener = createServer()
await new Promise((accept) => listener.listen(0, '127.0.0.1', accept))
const port = listener.address().port
await new Promise((accept) => listener.close(accept))
const profile = resolve(root, 'artifacts/desktop/smoke-profile')
await mkdir(profile, { recursive: true })
const child = spawn(exe, ['--diagnostics'], {
  cwd: output,
  windowsHide: false,
  stdio: 'ignore',
  env: {
    ...process.env,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}`,
    WEBVIEW2_USER_DATA_FOLDER: profile,
  },
})
let browser
try {
  await expect
    .poll(
      async () => {
        try {
          return (await fetch(`http://127.0.0.1:${port}/json/version`)).ok
        } catch {
          return false
        }
      },
      { timeout: 30000 },
    )
    .toBe(true)
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
  const context = browser.contexts()[0]
  await expect.poll(() => context.pages().length).toBeGreaterThan(0)
  const page = context.pages()[0]
  const holdMode = async () => {
    const mode = page.getByRole('button', { name: 'Kids / Parents', exact: true })
    await expect(page.locator('[data-mode-toggle]')).toHaveCount(1)
    const before = await page.locator('.mode-control').getAttribute('data-mode')
    await mode.hover()
    const began = Date.now()
    await page.mouse.down()
    try {
      await expect(page.locator('.mode-control')).toHaveAttribute(
        'data-mode',
        before === 'parents' ? 'kids' : 'parents',
        { timeout: 10000 },
      )
      expect(Date.now() - began).toBeGreaterThanOrEqual(1900)
    } finally {
      await page.mouse.up()
    }
  }
  await expect(page.getByRole('button', { name: "Let's play" })).toBeVisible({ timeout: 30000 })
  expect(new URL(page.url()).origin).toBe('https://littleworld.invalid')
  await page.getByRole('button', { name: "Let's play" }).click()
  await page.getByRole('button', { name: /Magic Garden/ }).click()
  await expect(page.getByRole('group', { name: 'Magic Garden play area' })).toBeVisible()
  const diagnostics = async () => {
    let snapshot
    // The host rewrites this optional file every 100 ms. Retry partial writes
    // and reject stale snapshots from an earlier process instead of racing IO.
    await expect
      .poll(async () => {
        try {
          const next = JSON.parse(await readFile(resolve(output, 'diagnostics.json'), 'utf8'))
          if (next.processId !== child.pid) return false
          snapshot = next
          return true
        } catch {
          return false
        }
      })
      .toBe(true)
    return snapshot
  }
  await expect.poll(async () => (await diagnostics()).state.status).toBe('active')
  await expect.poll(async () => (await diagnostics()).hookRegistrationCount).toBe(3)
  const modeBefore = await page
    .getByRole('button', { name: 'Kids / Parents', exact: true })
    .boundingBox()
  await holdMode()
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  const modeAfter = await page
    .getByRole('button', { name: 'Kids / Parents', exact: true })
    .boundingBox()
  expect(modeAfter?.x).toBeCloseTo(modeBefore?.x ?? 0, 0)
  expect(modeAfter?.y).toBeCloseTo(modeBefore?.y ?? 0, 0)
  await expect(page.getByRole('switch', { name: 'Kid Mode', exact: true })).toHaveCount(0)
  await expect.poll(async () => (await diagnostics()).state.status).toBe('ready')
  await page.screenshot({
    path: resolve(root, 'artifacts/windows-native-parents.png'),
    animations: 'disabled',
  })
  await holdMode()
  await expect.poll(async () => (await diagnostics()).playing).toBe(true)
  await expect.poll(async () => (await diagnostics()).state.status).toBe('active')
  await expect.poll(async () => (await diagnostics()).hookRegistrationCount).toBe(5)
  const active = await diagnostics()
  expect(active.processId).toBe(child.pid)
  expect(Date.now() - Date.parse(active.recordedAtUtc)).toBeLessThan(2000)
  expect(active.hookInstalled).toBe(true)
  expect(active.state.enabled).toBe(true)
  expect(active.state.status).toBe(active.foreground ? 'active' : 'ready')
  // Heartbeats must keep the lease alive without continuously renewing the hook.
  await page.waitForTimeout(650)
  expect((await diagnostics()).hookRegistrationCount).toBe(active.hookRegistrationCount)
  expect(await page.evaluate(() => globalThis.document.fullscreenElement)).toBeNull()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep exploring', exact: true })).toBeVisible()
  await expect.poll(async () => (await diagnostics()).playing).toBe(false)
  const paused = await diagnostics()
  expect(paused.state.status).toBe('ready')
  expect(paused.nativeDownCount).toBe(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(async () => (await diagnostics()).hookRegistrationCount).toBe(7)
  await expect.poll(async () => (await diagnostics()).state.status).toBe('active')
  // Stall only the renderer: the host must turn Kid Mode off independently.
  const stall = page.evaluate(() => {
    const deadline = performance.now() + 2200
    while (performance.now() < deadline) {
      /* deliberate test-only renderer stall */
    }
  })
  // Observe the timeout while the renderer is stalled, not only after it
  // recovers and starts delivering queued messages again.
  await Promise.all([
    stall,
    expect.poll(async () => (await diagnostics()).state.enabled).toBe(false),
  ])
  await expect(page.getByRole('button', { name: 'Keep exploring' })).toBeVisible()
  const watchdog = await diagnostics()
  expect(watchdog.playing).toBe(false)
  expect(watchdog.state.status).toBe('error')
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect.poll(async () => (await diagnostics()).state.status).toBe('active')
  await expect.poll(async () => (await diagnostics()).hookRegistrationCount).toBe(9)
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Parent settings', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kids / Parents', exact: true })).toBeVisible()
  await expect.poll(async () => (await diagnostics()).state.enabled).toBe(false)
  await page.getByRole('button', { name: 'Exit LittleWorld', exact: true }).click()
  await expect.poll(() => child.exitCode).toBe(0)
  await writeFile(
    resolve(root, 'artifacts/windows-native-smoke.json'),
    JSON.stringify(
      {
        passed: true,
        webView: browser.version(),
        active,
        paused,
        watchdog,
        physicalKeyboardVerified: false,
        note: 'Real native host and hook lifecycle; no Windows keyboard input was injected.',
      },
      null,
      2,
    ),
  )
  process.stdout.write(
    'Native WebView2 smoke passed: bundled UI, automatic acknowledged mode entry, hook lifecycle, pause release and close. No Windows keys injected.\n',
  )
} finally {
  await browser?.close().catch(() => undefined)
  if (child.exitCode === null) child.kill()
}
