# Engineering & Quality Specification

Version 1.0 · 17 November 2026 · Implementation and release contract

## Engineering boundary

When implementation begins, use this browser-only MVP baseline. No HTTP API, database schema, authentication, server actions, SSR, cloud speech, or AI service is part of this specification. Internal TypeScript interfaces replace speculative REST endpoints. Static file delivery is infrastructure, not a reason to add backend logic.

The [domain specification](02-domain-model-and-business-rules.md) owns defaults, entity caps, input rates, audio limits, and lifecycle behavior. Import constants from one domain module rather than duplicating numeric values across scenes and tests.

Keep all app UI controls in `src/components/ui`. Pages and worlds consume these components rather than raw interactive HTML or direct Radix imports. App-styled primitives retain native semantics and accessible interaction behavior. Forms use `noValidate` plus inline app validation. ESLint enforces the control boundary and rejects browser dialog/picker calls and native tooltip attributes; browser tests cover custom dropdown/slider keyboard, pointer, touch, focus return, persistence, and confirmation behavior.

## Privacy and permissions

| Area               | Required behavior                                                                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personal data      | No child names, birthdates, photos, voice, identifiers, profiles, or behavioral records                                                                     |
| Local preferences  | Only the versioned preference fields; no access credentials                                                                                                 |
| Session data       | Memory only; discarded on reload/end; no event log                                                                                                          |
| Network            | Same-origin static files and normal browser update checks only; no beacons, analytics, remote fonts, CDN scripts, or cloud content                          |
| Device permissions | Never request camera, microphone, location, notifications, clipboard, filesystem, or connected-device access                                                |
| Fullscreen         | Browser-tab Start/Resume request; installed display mode is respected; explicit parent action remains; full-viewport fallback; End exits element fullscreen |
| Local reset        | Removes preferences only, applies defaults; browser site-data deletion controls offline assets                                                              |
| Diagnostics        | Development-only console summaries; no typed keys, gate answers, or input histories; no remote error reporting                                              |

Hosting/CDN infrastructure necessarily receives requests and may process connection metadata such as IP addresses and user-agent information. “No analytics” does not mean “no network metadata.” Review hosting logging, retention, and any optional Cloudflare analytics before public release; keep optional product analytics disabled. Parent privacy copy must describe these actual arrangements without claiming legal certification or zero collection by infrastructure.

Child-directed privacy obligations depend on the final audience, jurisdictions, and collection practices. This blueprint avoids collecting child data; it does not establish regulatory compliance or treat a hold gesture as legal parental consent. Reassess before any data collection is added.

## Security and content controls

Use HTTPS outside localhost. Bundle reviewed content locally and maintain an asset inventory including source, author/license, modification rights, attribution requirements, and review status. No user uploads, remote embedding, HTML content injection, or executable content feeds.

The main trust boundaries are downloaded application code, browser storage, and the host's delivery configuration. Validate stored preferences as untrusted input. Keep literal world IDs and asset IDs allowlisted. No `eval`, dynamic code construction, unsafe HTML rendering, secrets in frontend environment variables, or external return URLs.

Provide static response headers using Cloudflare's `_headers` support, verified on deployed-preview responses. Suggested production policy to validate with the actual generated build:

```text
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=()
```

Inline styles are permitted for bounded positioning and UI primitive behavior; inline scripts and eval are not. Configure PWA registration as a same-origin script/module rather than injecting an inline script. If a primitive or asset fails under this policy, resolve the concrete incompatibility; do not broadly enable third-party origins. Development HMR policy can differ from production. Unsupported Permissions-Policy directives are not a substitute for avoiding permission calls. [Cloudflare static headers](https://developers.cloudflare.com/workers/static-assets/headers/).

Set correct JS/CSS/audio/manifest MIME types. Cache content-hashed assets immutably; HTML and the service-worker script must remain update-discoverable. Do not expose deployment credentials in the app. No CORS policy or auth token is needed because there is no application API.

## Internal contracts

Illustrative public shapes for shared modules; implementation may refine names while retaining the domain behavior:

```ts
type WorldId = 'garden' | 'animals' | 'shapes' | 'rhythm'
type Point = Readonly<{ x: number; y: number }> // normalized 0..1
type Source = 'keyboard' | 'pointer' | 'assistive'
type PlayAction =
  | { type: 'explore'; source: Source; at?: Point }
  | { type: 'activate'; source: Source; targetId: string }
  | { type: 'spawn-shape'; kind: 'circle' | 'square' | 'triangle' }
  | { type: 'select-shape'; entityId: string }
  | { type: 'move-shape'; entityId: string; to: Point }
  | { type: 'finish-move'; entityId: string }
  | { type: 'cancel-move'; entityId: string }
  | { type: 'clear-shapes' }

type Admission = 'accepted' | 'dropped'
type CueResult = 'played' | 'suppressed' | 'unavailable'
type OfflineStatus = 'unsupported' | 'preparing' | 'ready' | 'failed'

interface InputBudget {
  admitDiscrete(nowMs: number): Admission
  reset(nowMs: number): void
}

interface AudioService {
  unlockFromGesture(): Promise<boolean>
  requestCue(assetId: string): CueResult
  setPreferences(muted: boolean, volume: number): void
  stopAll(): void
  dispose(): void
}

interface PreferencesStore {
  load(): { value: PreferencesV1; persistent: boolean }
  save(value: PreferencesV1): { ok: boolean }
  reset(): { ok: boolean }
}
```

`PreferencesV1` is defined in the domain specification. `requestCue` operates on prepared buffers; loading/decoding is separate and unavailable buffers are not queued. Lifecycle calls invalidate pending async work so a late decode cannot start sound after pause. Tests must distinguish suppression from unavailable content without converting either into a user-facing error toast for every key press.

Discrete scene spawn/activation/select/finish/clear actions share the admission budget. Continuous pointer/keyboard movement is coalesced per frame, bounded by ownership and position constraints, and cannot spawn entities or audio. Pause, mute, cancel, resume, and access to parent controls never consume play tokens; a saturated world must not block safety controls. Invalid entity IDs and non-finite coordinates are ignored. Routes and DOM events cannot directly bypass the domain service.

Avoid duplicate pointerdown/click behavior: native controls use semantic activation once, while direct-manipulation handlers track drags and suppress only the resulting duplicate scene click. Assistive-generated click remains supported. Tests must cover both paths instead of disabling all click events to fix duplication.

## Performance and reliability budgets

These are release targets to measure, not achieved results. Use an M1 device sheet identifying actual model, OS, browser/version, screen dimensions, and test build. Reference classes: household Windows laptop, midrange Android phone, and an iPhone/iPad available for physical testing. Record the models before tuning; do not silently substitute a powerful desktop for the phone target.

| Measure                        | Target                                                                 | Method                                                                  |
| ------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Initial JS + CSS transfer      | At most 300 KiB compressed, excluding later world/audio assets         | Production build report and response sizes                              |
| Total required offline package | At most 9 MiB of emitted file bytes                                    | Build inventory, deduplicated paths                                     |
| Largest required asset         | At most 1 MiB                                                          | Build inventory; PWA precache inclusion verified                        |
| Welcome usable                 | Within 3 s on reference desktop under 10 Mbps / 100 ms RTT, cold cache | Browser performance run; exclude dependency/build time                  |
| Input to visual response       | p95 at most 100 ms for admitted actions                                | Mark admitted action and first response frame over at least 200 actions |
| Continuous movement            | p95 frame interval at most 33 ms on reference touch devices            | Trace a 30-second shape movement sequence                               |
| World switching, cached        | Within 500 ms to interactive scene                                     | At least 20 switches with all assets prepared                           |
| Long play                      | No unhandled errors or growing entity/audio/listener counts            | 15-minute mixed-input run and before/after resource inspection          |
| Stress load                    | Stable bounds at 100 raw discrete events/s plus five pointers for 60 s | Synthetic admission stress plus rendered browser test                   |

Performance samples separate admitted from deliberately dropped inputs. Synthetic raw events do not prove OS shortcut interception, physical device behavior, or audible comfort. Local gain caps cannot guarantee sound-pressure levels; caregiver listening review on real hardware is required. If targets fail, reduce media/animation or profile before introducing a new renderer.

## Test strategy

Use small unit tests for invariants and meaningful integration/browser tests for real risks. Do not mirror every component or test exact implementation details.

| Layer                    | Required coverage                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain unit              | Token refill/burst/drop; finite positions; plant/shape caps; replacement; preference validation/defaults; reminder clock excludes pauses                         |
| Service integration      | One audio source; spacing/mute/cancel; rejected resume; pending decode after pause; storage read/write failures                                                  |
| UI integration           | Hold/direct parent entry and cancellation; reset confirmation; direct parent route; focus return; key handling outside scene; no double pointer/click activation |
| Browser                  | Start/chooser/all worlds; route refresh; pointer and keyboard movement; mute/pause/resume; reset; scene error recovery                                           |
| Offline production build | Full precache inventory; never-visited world/audio offline; cold close/reopen; interrupted preparation; blocked storage                                          |
| Update production build  | Build A running in two tabs, install B, no forced reload; close both, reopen B; failed B installation preserves A                                                |
| Accessibility            | axe on welcome, chooser, parent overlays, each world; manual keyboard/focus, zoom, contrast, reduced motion, screen-reader spot checks                           |
| Physical devices         | Audio unlock/return, gestures, multitouch, rotation, fullscreen denial/exit, standalone installation, OS containment help                                        |

Playwright Chromium/WebKit/Firefox projects give engine coverage. They do not replace a real iOS Home Screen web app, Android device, or Windows shortcut check. Run PWA tests against built/served output or a deployment preview; the HMR dev server is not offline release evidence. Capability denial and fallback paths must be tested as deliberately as successful API calls.

## Device safety matrix

Record actual results as `app-handled`, `OS-controlled`, or `known limitation`; include device/browser/build, setup, expected result, and observed result.

| Scenario                                        | Expected app behavior                                                                                                                   | External boundary                                              |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Ordinary keys / held keys / rapid input         | Deterministic admitted effects; repeat ignored; caps hold                                                                               | Hardware may send different raw sequences                      |
| Tab / Enter / Space / arrows                    | Accessible focus and control activation; no duplicate world action                                                                      | Assistive technology may own some keys                         |
| Escape                                          | Cancel move or pause when delivered; request available keys via feature-detected Keyboard Lock in fullscreen; release on lifecycle exit | Browser owns emergency exit; fallback may consume Escape first |
| Ctrl+W / Ctrl+R / Alt+Left / browser Back       | No claim of blocking; next fresh load requires Start                                                                                    | Browser controls close/reload/navigation                       |
| Alt+Tab / Win key / Alt+F4 / Ctrl+Alt+Delete    | No combination-specific handler; single delivered Win presses are handled during play; pause on blur/hidden                             | Windows controls these actions                                 |
| Browser chrome / touchpad gestures              | App does not invoke navigation itself                                                                                                   | Browser/OS may navigate or switch apps                         |
| Android Back/Home/overview gestures             | Pause if focus lost; respect system behavior                                                                                            | Screen pinning configuration is external                       |
| iOS edge/system gestures and Guided Access exit | Pause when lifecycle events arrive                                                                                                      | Guided Access and system passcode are external                 |
| Fullscreen denied / unsupported                 | Normal responsive play; no repeated prompt                                                                                              | API support and permissions vary                               |
| Screen rotation / pointer cancellation          | No stuck drag or stuck sound; controls remain reachable                                                                                 | Browser may cancel active pointers                             |
| Connectivity/storage changes                    | Honest offline status; no infinite spinner                                                                                              | Browser may evict caches                                       |

Keyboard Lock is an optional fullscreen enhancement: feature-detect the API in a secure context, request all available keys with `navigator.keyboard.lock()`, and tolerate synchronous failure or promise rejection. Keep contextual Escape behavior and the browser-owned emergency exit; never promise OS-level containment. Release on blur/hidden/fullscreen exit/End/unmount, and handle late promise resolution so canceled requests cannot retain a lock or re-enter fullscreen. Reacquire from an explicit activation. The product remains useful without this API. [Keyboard Lock specification](https://wicg.github.io/keyboard-lock/), [Fullscreen behavior](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API).

## Acceptance traceability

| PRD criteria | Main implementation owner            | Required evidence                                                                   |
| ------------ | ------------------------------------ | ----------------------------------------------------------------------------------- |
| AC01, AC07   | Router, session, parent UI           | Fresh/direct-link, history, and refresh tests                                       |
| AC02–AC05    | World rules and shared input         | Content tests, interaction tests, bound/stress report                               |
| AC06         | Audio and session lifecycle          | Denial, hidden, mute, late-work cancellation; physical listening check              |
| AC08         | Preferences adapter                  | Invalid JSON/schema/range, denied access, failed writes                             |
| AC09–AC11    | Offline adapter and generated worker | Build inventory, interrupted preparation, cold offline, two-version/two-tab results |
| AC12–AC13    | Shared UI and world semantics        | Automated scan, keyboard/zoom review, responsive screenshots                        |
| AC14         | Content/build/hosting                | Deployed request inventory and actual headers                                       |
| AC15         | Parent help and release report       | Copy review and completed physical-device matrix                                    |
| AC16         | Build/world services                 | Named-device budget report                                                          |

## AI coding and change standards

1. Read this blueprint and applicable repository instructions before changing scope. Implement one milestone at a time with a working vertical slice.
2. Preserve the no-backend boundary. Do not scaffold an API, ORM, auth provider, telemetry SDK, progress system, or unused future abstractions.
3. Use strict TypeScript, discriminated unions, small named functions, explicit adapter boundaries, and runtime validation at storage/content boundaries. Avoid unexplained `any`, broad lint suppression, and non-null assertions.
4. Share constants and service behavior across worlds. Keep local rendering logic local; introduce a common abstraction after a real second use, not as a plugin framework in advance.
5. Feature-detect browser APIs and handle rejected promises. Every listener, animation frame, timer, pointer capture, audio source, and context owner needs a cleanup path. React development remounts must not duplicate them.
6. Keep assets local and licensed. Do not fetch random web images, invoke cloud AI at runtime, or copy research-image URLs into production content.
7. Use shadcn primitives selectively, preserving labels/focus behavior. Do not replace semantic controls with unlabeled clickable SVGs or globally capture keyboard navigation.
8. Add tests for risks and invariants affected by a change. Do not add redundant snapshots or re-run broad suites without a relevant change/failure.
9. Before handoff, run the appropriate typecheck, lint, unit/integration/browser checks and production build. Report which checks ran, which failed, and which require unavailable physical devices. Never claim tests or deployment occurred from a document-only task.
10. Update documentation when implemented scope or behavior changes. Report material deviations explicitly instead of hiding them in generic “cleanup.”

## Release gate and recovery

A release candidate passes only when every AC has evidence, required assets are reviewed/licensed, production network/header checks pass, and required device results are recorded. Block on crashes, missing core offline content, audio continuing after pause, unbounded work, parent controls accidentally exposed through a route, inaccessible essential actions, or misleading containment claims. Cosmetic refinements can be logged without blocking a functional release.

Retain the last known-good static build and its generated configuration. For a deployment regression, roll back hosting, verify fresh online behavior, then publish an update that cached clients can discover normally. Explain that installed offline clients can remain on their cached build until they connect and close all app windows. Avoid remotely forcing refresh during play. No database restore, migration rollback, or server session recovery exists in this MVP.

At blueprint creation the repository contained documentation only. Implementation and automated verification are now tracked in [implementation status](../implementation-status.md); physical-device review and hosted deployment remain separate release steps.
