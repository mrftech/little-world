# LittleWorld for Windows

This optional Windows x64 app wraps the same React playground in WebView2. Entering **Kid Mode** automatically enables native handling for both Windows keys, F1–F24, Caps/Num/Scroll Lock, standalone modifiers, Pause/Break, Print Screen, Context Menu, and delivered browser/media/launch keys. There is no separate Kid Mode switch. Letters, numbers, punctuation and navigation keep the existing bounded React input handling. Escape cancels a shape move or pauses play; release and press it again from Pause to resume. No backend, database, localhost bridge server, registry change, administrator requirement, or shortcut-specific rules are added.

## Build and run

From the repository root, using pnpm 11.6.0:

```powershell
pnpm run desktop:setup
pnpm run desktop:test
pnpm run desktop:build
pnpm run desktop:start
```

Setup verifies Microsoft's SHA512 and extracts .NET SDK **10.0.404** under ignored `artifacts/tooling`. It does not install a global SDK. NuGet packages also stay there. The project pins Microsoft.Web.WebView2 **1.0.4314.35**. The published app includes its .NET runtime and requires the Microsoft Edge WebView2 Runtime. If it is missing, install the Evergreen Runtime from [Microsoft](https://developer.microsoft.com/microsoft-edge/webview2/).

The launch file is `artifacts/desktop/win-x64/LittleWorld.exe`. Keep the **entire win-x64 folder** together, including `wwwroot` and the runtime DLLs. There are two unsigned preview distributables: a per-user Setup installer (the recommended download) and a portable ZIP. Create the ZIP with `pnpm run desktop:package -- -Version desktop-v0.1.0-preview` after building; the archive `LittleWorld-desktop-v0.1.0-preview-win-x64.zip` and its SHA-256 file are written under ignored `artifacts/release`. Then create the installer from those staged files with `pnpm run desktop:installer -- -Version desktop-v0.1.0-preview`; it requires Inno Setup 6 and writes `LittleWorld-Setup-desktop-v0.1.0-preview-win-x64.exe` to the same folder.

Pushing an existing-format `desktop-v*-preview*` tag starts `.github/workflows/desktop-release.yml`. It runs the release checks, builds and packages Windows x64, then creates or refreshes a **draft GitHub Release**. It never publishes a release. Review the draft and the owner checklist in [public release readiness](../docs/public-release-readiness.md) before publishing.

The native window fills the primary screen without DOM fullscreen or its browser exit overlay. Protection is off at launch. **Let's play**, switching from Parents to Kids, and Pause's **Keep exploring** obtain Windows confirmation before entering play. Failures stay inline; dismissal, focus loss, or route changes cancel pending entry so late replies cannot resume play.

One **Kids / Parents** control stays at the same viewport top-right position in welcome, chooser, play, Pause and Parents. Hold for two seconds to switch either way; keyboard/assistive activation switches directly. Both labels stay visible, with the current mode underlined. The control is inside the active modal focus layer, above the backdrop and outside its scrolling card. There is no separate settings Start/Resume button, Close button or Kid Mode switch. Read-only lock details remain in Settings. Escape from Parents keeps an active session paused; release and press Escape again from Pause to resume. End play ends the session. Exit LittleWorld remains under Device & app. Normal new keyboard input returns while paused, in Parents or away from the app. No registry or other-app settings are changed.

All scenes, sound, fonts, and UI ship in `wwwroot`; the host checks the asset inventory before loading React. A virtual HTTPS origin serves those local files. The Windows host does not register the PWA service worker. Preferences use a separate WebView2 profile under `%LOCALAPPDATA%\LittleWorld\WindowsPrototype`, independent of the browser version.

## Guard and bridge

- A dedicated STA message thread owns the keyboard hook. The callback suppresses the listed system keys before their usual action and queues a bounded generic play pulse. Ordinary typing/navigation remains in React, preserving shape movement and focused controls' Tab/Enter/Space actions. It never calls React, writes logs, or waits for renderer work in the hook.
- Each eligible play entry renews the hook on its owning thread, with one additional renewal after a 300 ms focus-settling period. The guard reports active only after successful registration. Pause/focus loss cancels pending renewals; heartbeats do not repeatedly reinstall the hook. Held-key releases and Num Lock correction survive renewal. This addresses older registrations falling behind shortcut utilities: Windows inserts new hooks at the [front of the chain](https://learn.microsoft.com/en-us/windows/win32/winmsg/about-hooks#hook-procedures). Avro's published [foreground-change handler](https://github.com/omicronlab/Avro-Keyboard/blob/master/Keyboard%20and%20Spell%20checker/Forms/uForm1.pas) renews its own hook on a 100 ms window-check timer. This is evidence for the conflict mechanism, not proof of the installed Avro version's behavior. No Avro configuration, process, hotkey registration, or system settings are changed. A utility that installs another hook later can still take precedence; this is not a permanent priority guarantee.
- The correction follows Microsoft's PowerToys Num Lock suppression pattern: Num Lock can change state before the hook; swallowing the original event alone is insufficient. Our correction events are swallowed by the same hook and cannot create another play pulse. See [PowerToys keyboard manager](https://github.com/microsoft/PowerToys/blob/main/doc/devdocs/modules/keyboardmanager/keyboardmanager.md#suppressing-num-lock-in-a-keyboard-hook).
- Caps Lock and Scroll Lock use ordinary hook suppression; the Num Lock correction is kept specific to Num Lock. Physical toggle states and keyboard LEDs require device testing.
- The guard requires enabled Kid Mode, an active world, foreground ownership, a responsive bridge, and a fresh host lease. Pause, Parents, focus loss, navigation, close, or failure disarms it. Resuming play is explicit. A release matching an already consumed down is still swallowed after disarming to avoid leaking a Windows-key release; releases inherited from outside guarded play pass through.
- Held state is tracked per key. Auto-repeat produces no extra play pulse; Pause is treated as a non-repeating impulse for keyboards which omit its key-up. Duplicate bridge sequences and DOM copies of native-owned keys do not double-play. Existing input budgets still apply.
- JSON messages are versioned and narrowly typed: `hello`, `heartbeat`, `playState`, `setKidMode`, `close`; responses are `state`, `play`, `suspend`. Native code validates the exact app origin, payload size/depth and command type. Navigation, subframes, new windows and resources are constrained; there is no generic native object or script execution bridge.
- A 400 ms renderer heartbeat and short native lease make an unresponsive UI fail open. The hook also checks foreground ownership on every event. Windows can silently remove timed-out hooks, so this remains a prototype, not device containment. See [Microsoft's hook requirements](https://learn.microsoft.com/en-us/windows/win32/winmsg/lowlevelkeyboardproc) and [WebView2 security guidance](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security).

## Verification and acceptance

`desktop:test` passes 409 native policy, origin, malformed-message, repeat, balanced-release, Escape, x64 interop and activation checks **without installing a hook or injecting keys**. Activation checks model a newest-first utility hook chain, delayed utility registration, all F1–F24, cancellation before/after installation, no continuous hook churn, foreground loss, lease expiry and registration failure. Vitest passes 42 tests, including native key classification, bridge acknowledgement, duplicates, failures and cleanup. Browser tests include a simulated WebView2 transport, system-key duplicate suppression, ordinary shape movement, accessible controls and contextual Escape on desktop and touch. See [implementation status](../docs/implementation-status.md) for the latest complete-suite result.

`pnpm run desktop:smoke` tests the actual published executable using [Playwright's WebView2 connection](https://playwright.dev/docs/webview2). It uses a separate test profile and an ephemeral debugging port only for that child process. Verified with WebView2 157.0.4341.46: local UI loading, host-confirmed Kid Mode, installed native hook, foreground active state, fresh process/timestamp, two registrations per play entry with no ongoing heartbeat churn, renewal on resume, Escape pause/resume, renderer-stall watchdog, explicit Resume Kid Mode recovery, parent deep-link reload and clean process exit. The result is saved under `artifacts/windows-native-smoke.json`. It sends no Windows keyboard events and does not establish Num Lock toggle preservation or the physical Avro F12 outcome. Normal app launches do not enable debugging.

The app can start with optional local diagnostics:

```powershell
pnpm run desktop:start -- --diagnostics
```

This writes `diagnostics.json` under `%LOCALAPPDATA%\LittleWorld\Windows`: process ID, capture time, guard status, three lock states, hook-registration count and aggregate counters (including function-key downs observed/suppressed while foreground), plus a small `startup-stage.txt` marker. It records no typed text, individual key identities, or network telemetry. A zero function-key count cannot distinguish a key consumed by an earlier hook from a key never pressed. Play messages carry only `GuardedKey` and an increasing sequence. These files describe that diagnostic run and may remain after closure; normal launches do not write them. Startup failures write `startup-error.txt` to the same user data folder. The app does not write settings or diagnostics beside its executable.

**Physical-keyboard acceptance remains required for the expanded key set.** The user reported the original Num Lock prototype working. The Windows Computer Use helper could not initialize during that implementation; the supported WebView2 browser connection tested the host instead. Automated policy and DOM tests do not certify Windows shell suppression or physical LEDs. Perform this acceptance run:

| Step                                                          | Expected result                                           |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| Launch with Kid Mode off; note original Num Lock state        | App does not change that state                            |
| Pause, set Num Lock ON, then resume Kid Mode in Garden               | Guard active only while foreground and playing            |
| Press/release Num Lock once; repeat slowly five times         | State and keyboard light remain ON; one plant per press   |
| Hold Num Lock, then release                                   | One play response for the hold; state remains ON          |
| Tap each Windows key, then hold/release each                  | Play response; Start stays closed; no repeated response   |
| Try F1, F5, F10, F11, F12 and the remaining function keys     | Play without Help, reload, menu, fullscreen or DevTools   |
| Leave Avro running; enable Kid Mode and resume, then tap F12 and other assigned F-keys; repeat after switching away/returning and explicit Resume | Play responds; shortcut utility stays unchanged during active play. Verify its shortcuts work normally again after pausing. Physical retest pending. |
| Start Caps Lock and Scroll Lock ON, then OFF in separate runs | Each keeps its starting state; one play per press         |
| Try Shift/Ctrl/Alt alone, Pause/Break, Print Screen and Menu  | Bounded play; no menu or screenshot action                |
| Try available browser/media/launch/sleep keys                 | Play if delivered to the hook; note hardware exceptions   |
| Select a shape; use arrows, Enter, Tab and Escape             | Movement, control activation and cancel/pause retained    |
| Pause, open Parents, switch apps, and close in separate runs  | Guard releases; no play behind dialogs or outside the app |
| Repeat the same checks starting with Num Lock OFF             | State and light remain OFF during guarded play            |
| Press Escape while moving a shape, then again                 | Existing cancel/pause behavior remains available          |
| Pause or open Parents and press Num Lock                      | Normal toggle behavior returns                            |
| Finish                                                        | Restore the original Num Lock state                       |

Record device, Windows/WebView2 versions and observed results. Restore all original lock states when finished. Do not infer physical toggle preservation from a DOM event, policy test, or mock bridge. Firmware-managed Fn, power, brightness and other device functions may bypass normal keyboard events; they are outside a reliable hook guarantee. Secure system screens are not controlled by this app. The ordinary website/PWA does not gain this native protection.
