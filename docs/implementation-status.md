# Implementation status

17 November 2026 · First playable local MVP · Not a public release

## Implemented

- React 19.3.1, React Router 8.5.1 Declarative Mode, strict TypeScript, Vite 8.3.8, Cloudflare Vite Plugin 1.69.1, Tailwind CSS, and locally owned, app-styled primitives following shadcn patterns with Radix behavior for Dialog/Select/Slider. Shared Button, Input, Link, Switch, Field, SegmentedControl, and ConfirmPanel components are used throughout; there are no visible native dropdowns/range inputs, browser alert/confirm/prompt dialogs, validation bubbles, or native title tooltips. ESLint enforces the shared-control boundary.
- Original illustrated welcome page and chooser; edge-to-edge Garden, animal farm, Shapes, and Rhythm Room scenes with compact floating controls and direct world dock. No play-page header, title row, activity card border, footer, or helper paragraph. All illustrations are bundled SVG/DOM; typography uses locally bundled Nunito headings and Andika 7.000-derived LittleWorld Reading text, with system fallbacks. Shared Text/Heading roles replace the old scattered font rules; decorative uppercase copy and serif artwork text are removed.
- Deterministic keyboard exploration, mouse/touch input, dropped input floods, bounded plant/shape collections, cancelable shape movement, tap-to-place, and keyboard placement.
- A shared audio service with local name-plus-imitation prototype clips, one concurrent source, gain cap, mute, autoplay fallback, and cancellation on pause.
- Direct caregiver settings, validated local preferences, sound/motion controls, active-play reminder, reset, local safety/privacy help, and end-play transition. Browser-tab Start/Resume request fullscreen; installed windows retain their mode, with an explicit parent Fullscreen action. Denial leaves the scene filling the browser viewport; End releases element fullscreen without closing an installed window. There is no parent approval state.
- Shared two-second Parents hold button with an elapsed-time progress ring, pointer ownership, cancellation, and one completion per hold. Keyboard/assistive activation and Pause → Parents provide non-timed access directly to settings. Fullscreen requests feature-detected Keyboard Lock for all available keys with denial fallback and lifecycle cleanup; contextual Escape remains available.
- Focus-managed pause and parent dialogs, scene-scoped keyboard handling, explicit resume, background pause, and OS reduced-motion support.
- Production PWA precache with per-build inventory and revision-aware cache checks, failure/retry states, cold offline deep links, and updates deferred until controlled windows close.
- Static Cloudflare hosting configuration and response headers. There is no custom Worker entrypoint, API, database, account, telemetry, or third-party runtime content request.
- Reproducible unit/browser checks, build-budget checks, and a GitHub Actions workflow. The workflow runs lint, unit tests, the production build, and the browser suite on pushes to `main` and on pull requests; follow-up commits adjusted it for CI timeouts and the Cloudflare preview build. The latest GitHub run result is not recorded in this document.

## Parents UX review

The [Parents review](parents-ux-review.md) records 15 corrected UX areas: reachable actions, direct explicit Resume, safe close, background retention, accessible tabs/focus, reset confirmation/feedback, sound preview, effective device motion, accurate fullscreen/offline states, compact Windows details and acknowledged Kid Mode handoff. The web UI and portable Windows assets were rebuilt. Before/after phone and desktop captures are in artifacts; the targeted rerun also verifies the reset Escape order and Pause-to-Parents focus race.

## Verification

The final mode control is one **Kids / Parents** hold toggle at the same viewport top-right position in every view. Both labels stay visible, with the current mode underlined. It belongs to the active modal focus layer, above the backdrop and outside scrolling content. No duplicate control remains in the header/toolbar, and the separate Start/Resume button and Close button are removed from Parents. Pointer hold switches both ways; keyboard/assistive activation remains direct. Native acknowledgement, failures and cancellation are preserved.

Escape now toggles play and Pause on separate presses through the same acknowledged resume path. Auto-repeat and composing events cannot resume Pause; held repeats cannot immediately re-pause play. Outside clicks stay inert, and Escape still cancels a shape move first. Parent-close and reset Escape behavior remain separate. The visible pause hint and `aria-keyshortcuts` expose the resume shortcut.

The optional Windows WebView2/system-key prototype is implemented and builds without compiler warnings. Native policy/protocol/layout/activation checks: **409 passed**. Actual WebView2 smoke covers bundled UI, acknowledged Kid Mode, installed hook, foreground arming, pause release, parent deep-link reload and clean close. The reported Avro F12 conflict is addressed by hook renewal on play entry/resume plus one bounded focus-settling renewal, successful-registration acknowledgement and cancellation on disarm. Tests model hook ordering for all F1–F24; they do not certify the physical Avro shortcut outcome. No other app or system settings are modified. Physical verification of the expanded Windows/function/modifier/lock key set and Avro retest remain pending; no Windows keys are injected by the smoke test. See [desktop design and acceptance](../desktop/README.md).

Final local results:

| Check                 | Result                                                                                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript            | Passed                                                                                                                                                                                                                                                  |
| ESLint                | Passed, no warnings                                                                                                                                                                                                                                     |
| Vitest                | 42 tests passed across 7 files                                                                                                                                                                                                                          |
| Playwright | 93 browser cases verified; 3 intentional platform skips. Full 96-case run followed by enlarged-text and mode/focus/touch reruns (11 passed, 1 platform skip). |
| Accessibility         | No serious/critical axe violations in the seven checked screens and the open custom select on both viewports; no horizontal overflow                                                                                                                    |
| Shared controls       | Custom select keyboard/pointer selection and Escape/focus return, slider keyboard/mouse/native touch, switches, persistence, and inline reset confirmation passed on desktop and touch                                                                  |
| Icon alignment        | Visible cap-height/baseline alignment of left/right icons and icon-only controls passes on desktop/touch at 100%/200% text size, including the font-metric fallback                                                                                     |
| Parents hold          | Mouse and native touch progress/completion, short-tap rejection, early release, cancellation, secondary-pointer ownership, keyboard/assistive activation, Pause alternative, and direct settings entry pass                                             |
| Keyboard Lock         | Request/release/re-entry for available keys integration passes with a browser adapter probe; unit tests cover denial, missing/insecure API, lifecycle release, and late promise races. Native emergency-exit timing still needs physical-browser review |
| Typography            | Three local WOFF2 files, 148.8 KiB; pinned source/output hashes and retained OFL notices; family/weight/size, font-failure fallback, cold-offline fonts, and dock clearance checked                                                                     |
| Audio                 | All 8 MP3s decode in Chromium and meet the three-second duration budget                                                                                                                                                                                 |
| Offline               | Cold close/reopen, never-visited worlds, parent help, real interrupted-asset installation, and recovery passed                                                                                                                                          |
| Updates               | Two worker revisions/two windows: waiting while open, no active-play reload, activation after closure passed                                                                                                                                            |
| Immersive play        | Existing fullscreen lifecycle and viewport evidence covers the original three worlds; Rhythm Room is newly implemented and still needs viewport review                                                      |
| Hosting behavior      | Cloudflare production preview serves the expected CSP/security headers and only first-party runtime requests                                                                                                                                            |
| Production pnpm audit | No known advisories reported                                                                                                                                                                                                                            |

Screens checked for accessibility: welcome, chooser, Garden, Animals, Shapes, parent settings, and grown-up guide. Screenshots are written under ignored `artifacts/`; the tests reproduce them. These checks establish the prototype behavior, not the outstanding physical-device or educational claims.

Build inventory: **23 required application assets**, approximately **817.1 KiB**; approximately **163.1 KiB compressed JS/CSS**. Both are within the blueprint budgets. The worker's own code and imported Workbox runtime are separate browser-managed service-worker resources; cold-offline testing exercises their availability.

Reference environment: Windows development host, Node 24.13.0, **pnpm 11.6.0**, Chromium 159 via Playwright. The initial implementation used npm 11.6.2; the project has since migrated to pnpm exclusively, with the pinned package manager, `pnpm-lock.yaml`, install guard, repository instructions, and pnpm-based CI/scripts. Playwright defines two projects: 1365×900 desktop, which runs the complete suite, and 360×640 touch, which reruns only the viewport- and input-sensitive cases selected by the `grep` in `playwright.config.ts`. The 3840×2160 and 640×360 landscape sizes are covered by in-test viewport resizes, not separate projects. A touch viewport is emulation, not a physical Android/iOS test.

## Single-key play

Active worlds handle browser-delivered single keys across the scene and toolbar. Function keys, Pause/Break, Scroll Lock, navigation keys, and standalone modifiers enter the shared bounded play pipeline; defaults and repeats are suppressed. Escape retains shape cancellation/pause and native emergency exit. Focused controls retain normal activation, and Pause/Parents have normal keyboard navigation. No combination-specific shortcut blockers were added. Fullscreen requests all keys allowed by the browser/OS; unsupported/denied lock falls back to delivered-event handling.

Tests cover 46 individual named/printable keys with synthetic cancelable events, trusted browser-delivered F keys in Chromium fullscreen, repeat/flood limits, world switching/cleanup, focused controls, parent sliders, Escape, and existing shape movement. OS/firmware-reserved keys still require hardware review; browser tests do not establish physical Windows-key or Fn-key containment.

## Direct parent settings

A completed two-second hold opens settings directly, with keyboard/assistive and Pause → Parents alternatives. The arithmetic form, generator, approval state, and unused equation styles were removed. Settings still pause play, closing requires explicit Resume, and End play returns to welcome. Reset preferences retains its single inline confirmation. Direct links and reload also open settings without an entry challenge; the hold is an accidental-tap guard, not adult verification.

## Launch-aware display and caregiver help

Automatic Start/Resume/dock activation checks current display mode: standalone, minimal UI, window controls overlay, native fullscreen, and the legacy iOS standalone flag keep their window presentation. Element fullscreen already active on Resume retains Escape-lock behavior; an explicit parent Fullscreen action still works in standalone windows. Tests combine installed-mode emulation with real element fullscreen entry/exit, rather than claiming a real OS installation. The standalone manifest keeps both orientations; Pointer Lock is not requested. The landscape dock uses its natural content width, bounded by the viewport, to keep ordinary labels unbroken.

The reusable caregiver guide bundles installation/launch behavior, browser exit boundaries, and local summaries of Guided Access, Android app pinning, and Windows Assigned Access. Official links require deliberate caregiver activation and internet; the essential guidance remains available offline. OS setup is not performed or verified by the app. Actual installed-app launch, native browser exit affordances, screen-reader use, and OS containment remain physical-device checks.

## Typography implementation

The selected **Warm + clear** system uses Nunito 700–800 for expressive headings and Andika 7.000-derived LittleWorld Reading 400/700 for functional text. All type roles live in `src/styles/typography.css`; the root font size remains user-controlled. Font source URLs, source/output SHA-256 hashes, derivative naming, Unicode ranges, and OFL notices are in `public/fonts`. Normal builds use committed WOFF2 assets; explicit `pnpm run fonts:build` regeneration verifies pinned author sources. Three font files total **148.8 KiB**, below the enforced 150 KiB font budget. Optional stylistic alternates/small caps are omitted; default Latin shaping and hinting are preserved. See [typography research and system](typography-research-and-system.md).

## Decisions established during implementation

| Item                    | Actual result                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client build directory  | The frontend-only Cloudflare plugin emits flat `dist`; PWA and deployment checks follow that output                                                              |
| Workers compatibility   | Pinned to supported baseline `2026-11-01`; using the local calendar date caused the installed runtime's future-date check to reject preview                      |
| Preview port            | `5174`; the host refused binding the conventional `4173`                                                                                                         |
| Asset readiness         | Compare exact Workbox revision keys for stable paths and exact hashed URLs for JS/CSS; never infer readiness from an enduring preference                         |
| Update verification     | A test-only static host serves two worker revisions to prove waiting across two open windows and activation after both close; application files remain immutable |
| Interrupted preparation | A test-only host returns a real asset failure; retry can re-register after a failed first installation                                                           |
| Media                   | Offline local prototype speech and synthesized animal imitations; no runtime speech service                                                                      |

## Before public release

1. Listen to and review every clip with caregivers; confirm speech redistribution rights or replace the SAPI prototype names with appropriately licensed recordings. See [asset inventory](asset-inventory.md).
2. Test on physical Windows, Android, and iPhone/iPad devices, including installation, audio, real multitouch, rotation, fullscreen exit/denial, native Keyboard Lock/emergency exit where available, OS navigation, and external containment setup.
3. Complete the named-device latency/frame-time measurements and 15-minute mixed-input run. Current tests verify functional bounds; they do not establish all AC16 timing targets.
4. Review 200% zoom, screen-reader behavior, and actual touch-target comfort on hardware. Automated axe checks complement these reviews.
5. Review hosting logs/retention and production delivery, perform a real two-application-build deployment/rollback drill, and confirm all acceptance criteria have their final release evidence.

The initial dependency audit reported no production advisories and two low/four moderate development advisories through Workbox build dependencies; no forced/downgrade remediation was applied. This historical npm audit result is not a full security audit.

The pnpm migration imported the existing dependency resolutions, removed `package-lock.json`, and completed `pnpm install --frozen-lockfile` using pnpm 11.6.0. The install guard was checked against both package-manager identities and ran successfully during pnpm installation. The current production audit (`pnpm audit --prod --json`) reports no advisories.

Migration revalidation: `pnpm run typecheck`, `pnpm run lint`, `pnpm test` (13 passed), `pnpm run build`, and `pnpm run test:e2e` (24 passed, 2 intentional skips) all passed against the pnpm-installed dependency layout.

No Cloudflare account resources or hosted deployment have been created. No claim of OS containment, validated learning outcomes, or regulatory certification is made.
