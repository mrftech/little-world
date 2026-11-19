import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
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
const diagnosticsRoot = resolve(process.env.LOCALAPPDATA, 'LittleWorld/Windows')
await mkdir(resolve(root, 'artifacts/desktop'), { recursive: true })
const profile = await mkdtemp(resolve(root, 'artifacts/desktop/smoke-profile-'))
const launchedAt = Date.now()
const child = spawn(exe, ['--diagnostics'], {
  cwd: output,
  windowsHide: false,
  stdio: 'ignore',
  env: {
    ...process.env,
    // Match Playwright's foreground-rendering behavior for the automated
    // WebView2 window, even when another desktop window overlaps it.
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: [
      `--remote-debugging-port=${port}`,
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
    ].join(' '),
    WEBVIEW2_USER_DATA_FOLDER: profile,
  },
})
let browser
let page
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
      // A fresh WebView2 profile on a cold Windows runner can take longer
      // than browser tests that reuse an installed Chromium environment.
      { timeout: 120000 },
    )
    .toBe(true)
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
  process.stdout.write(`WebView2 connected after ${Date.now() - launchedAt} ms.\n`)
  const context = browser.contexts()[0]
  await expect.poll(() => context.pages().length).toBeGreaterThan(0)
  page = context.pages()[0]
  await page.bringToFront()
  // CDP mouse holds do not own the OS pointer capture in a WebView2 host.
  // Exercise native mode handoff through the accessible keyboard path;
  // the Playwright browser suite covers timed pointer/touch hold gestures.
  const switchMode = async () => {
    const mode = page.getByRole('button', { name: 'Kids / Parents', exact: true })
    await expect(page.locator('[data-mode-toggle]')).toHaveCount(1)
    const before = await page.locator('.mode-control').getAttribute('data-mode')
    await mode.press('Enter')
    await expect(page.locator('.mode-control')).toHaveAttribute(
      'data-mode',
      before === 'parents' ? 'kids' : 'parents',
    )
    if (before === 'kids')
      await expect(
        page.getByRole('heading', { name: 'Parent settings', exact: true }),
      ).toBeFocused()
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
          const next = JSON.parse(
            await readFile(resolve(diagnosticsRoot, 'diagnostics.json'), 'utf8'),
          )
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
  await switchMode()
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
  await switchMode()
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
  const parents = page.getByRole('dialog', { name: 'Parent settings', exact: true })
  await expect(parents.getByRole('heading', { name: 'Parent settings', exact: true })).toBeFocused()
  await parents.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect.poll(async () => (await diagnostics()).state.status).toBe('active')
  await expect.poll(async () => (await diagnostics()).hookRegistrationCount).toBe(9)
  await page.getByRole('button', { name: 'Kids / Parents', exact: true }).press('Enter')
  await expect(parents.getByRole('heading', { name: 'Parent settings', exact: true })).toBeFocused()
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
} catch (error) {
  const report = {
    processId: child.pid,
    exitCode: child.exitCode,
    launchedAt,
    error: String(error),
  }
  report.document = await page
    ?.evaluate(() => ({
      hidden: globalThis.document.hidden,
      focused: globalThis.document.hasFocus(),
      mode: globalThis.document.querySelector('.mode-control')?.getAttribute('data-mode'),
      hold: globalThis.document.querySelector('[data-mode-toggle]')?.outerHTML,
    }))
    .catch(() => null)
  for (const name of ['startup-stage.txt', 'startup-error.txt', 'diagnostics.json']) {
    report[name] = await readFile(resolve(diagnosticsRoot, name), 'utf8').catch(() => 'Not written')
  }
  await writeFile(
    resolve(root, 'artifacts/windows-native-failure.json'),
    JSON.stringify(report, null, 2),
  )
  process.stderr.write(`${JSON.stringify(report, null, 2)}\n`)
  throw error
} finally {
  await browser?.close().catch(() => undefined)
  if (child.exitCode === null) child.kill()
}
