# Software Architecture Document

Version 1.0 · 17 November 2026 · Proposed client-only architecture

Implementation note: the tested frontend-only Cloudflare Vite configuration emits the client artifact directly in `dist`, not `dist/client`. PWA generation and verification use that actual directory. The app pins Workers compatibility to `2026-11-01`, a baseline supported by the installed runtime. See [implementation status](../implementation-status.md) for current evidence.

Package-manager requirement: use **pnpm exclusively**, pinned to `pnpm@11.6.0` in `package.json`, with `pnpm-lock.yaml` as the only dependency lockfile. Development, deployment scripts, browser preview tests, and CI use pnpm. Import the existing dependency resolutions when migrating; do not update packages as part of a package-manager change.

## Architecture decision

Implementation extension: the user subsequently authorized an optional Windows-native prototype. `desktop/` hosts the same static React build in a C# WinForms/WebView2 window with a narrowly typed in-process message bridge and a native system-key guard (Windows, function, lock, modifier and other delivered system keys). Ordinary typing/navigation keeps the existing React path; Escape remains available. It adds no application server or database. The browser/PWA architecture below remains the default cross-platform delivery. See [Windows prototype design and acceptance](../../desktop/README.md).

Use a React single-page application with React Router v8 in Declarative Mode. Every activity runs in the browser. Cloudflare serves built files through Workers Assets; there is no custom Worker entrypoint or application server.

The official React Router documentation distinguishes basic Declarative routing from data/framework features. The Cloudflare Vite tutorial also provides a frontend-only stopping point before adding an API Worker. These support the proposed small architecture. [React Router modes](https://reactrouter.com/start/modes), [Cloudflare Vite tutorial](https://developers.cloudflare.com/workers/vite-plugin/tutorial/).

```mermaid
flowchart TD
  Host[Cloudflare Workers Assets: static files] --> Browser[Browser / installed PWA]
  Browser --> Shell[React shell and Router]
  Shell --> Play[Shared play session]
  Shell --> Parents[Parent settings and guide]
  Play --> Input[Input admission and normalization]
  Input --> World[Current SVG / DOM world]
  World --> Audio[Shared Web Audio service]
  Parents --> Local[localStorage: preferences only]
  Browser --> SW[Service worker]
  SW --> Cache[Cache Storage: versioned application assets]
```

The hosting Worker product and the browser service worker are different things. The former delivers files; the latter intercepts same-origin asset requests locally for offline use. Neither stores child records or runs application business logic on a server.

## Stack and version policy

| Layer         | Choice                                                    | Boundary                                                           |
| ------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| UI runtime    | React + React DOM, compatible stable 19.x                 | Browser rendering only                                             |
| Routing       | React Router 8.x, Declarative Mode                        | `BrowserRouter`, routes, links, navigation                         |
| Language      | TypeScript, strict mode                                   | UI, domain types, build config                                     |
| Build         | Vite + `@vitejs/plugin-react` + `@cloudflare/vite-plugin` | Local development, build, deployment integration                   |
| Styles        | Tailwind CSS with its Vite integration                    | Shared tokens and responsive layout                                |
| UI primitives | Selected shadcn/ui source components                      | Buttons, dialogs, slider, switch, alerts; no full dashboard kit    |
| Scenes        | SVG illustrations + semantic DOM controls                 | No Canvas/PixiJS/physics dependency in MVP                         |
| Sound         | Shared Web Audio API; bundled clips and synthesized notes | No microphone, speech service, external audio, or background music |
| Offline       | `vite-plugin-pwa`, Workbox `generateSW`                   | One generated service worker, full core precache                   |
| Preferences   | Validated localStorage adapter                            | No IndexedDB or database library                                   |
| Hosting       | Cloudflare Workers Assets                                 | Static asset delivery and SPA fallback                             |
| Tests         | Vitest, React Testing Library, Playwright, axe-core       | Rules, interactions, browser flows, accessibility checks           |

React Router's current upgrade guide specifies Node 22.22+ and React/React DOM 19.2.7+ for v8. Use a maintained Node LTS release satisfying all chosen packages, and compatible stable package versions; pin the actual resolved versions and package manager in M1. Do not invent a lockfile or claim that a dependency combination has been tested here. [React Router minimums](https://reactrouter.com/upgrading/v7), [Vite requirements](https://vite.dev/guide/).

The checked Cloudflare docs describe Vite Plugin v1 as stable and v2 as beta. Start with the supported stable line rather than introducing beta tooling. shadcn/ui documents Tailwind's Vite plugin path. Recheck compatibility when implementation begins. [Cloudflare plugin](https://developers.cloudflare.com/workers/vite-plugin/), [shadcn Vite setup](https://ui.shadcn.com/docs/installation/vite).

## Modules and state ownership

```text
src/
  app/                  router, providers, shell, error boundary
  pages/                welcome, chooser, play, parents, not-found
  components/ui/        selected shadcn primitives
  components/play/      play frame, world cards, pause overlay
  domain/               types, limits, input admission, preferences validation
  worlds/
    garden/             scene and pure world rules
    animals/            scene and content mapping
    shapes/             scene and movement rules
  services/
    audio/              one AudioContext, gain, clip loading, cancellation
    preferences/        localStorage adapter
    offline/            registration, readiness checks, update status
  content/              typed world/animal/asset definitions and copy
  assets/               local versioned illustrations and sound
  styles/               tokens, Tailwind entry, reduced-motion rules
public/                 manifest icons, static help assets, _headers
tests/                  cross-world browser journeys
docs/                   this blueprint, later verification reports
```

This is a proposed directory map, not generated scaffolding. Keep app-level state in a small reducer and React context. Local scene state belongs to its world. High-frequency pointer coordinates and audio nodes use refs or service state rather than rerendering the application tree. No Redux/Zustand/query cache/event bus is needed.

Domain rules are pure functions where practical. Inject clock/randomness into rules that need them. Browser adapters own AudioContext, storage, visibility, fullscreen, and service-worker APIs. Activities request effects through shared services rather than opening their own contexts or listeners.

## Routes and guards

| URL                     | Screen                    | Guard / fallback                                                     |
| ----------------------- | ------------------------- | -------------------------------------------------------------------- |
| `/`                     | Caregiver welcome         | Default fresh-document landing                                       |
| `/play`                 | World chooser             | Requires in-memory Start; otherwise show welcome                     |
| `/play/garden`          | Garden                    | Requires Start                                                       |
| `/play/animals`         | Animals                   | Requires Start                                                       |
| `/play/shapes`          | Shapes                    | Requires Start                                                       |
| `/play/rhythm`          | Rhythm Room               | Requires Start                                                       |
| `/parents`              | Parent settings and guide | Opens directly; pauses active play; closing requires explicit Resume |
| Unknown path / world ID | Local not-found screen    | Return to welcome/chooser according to session state                 |

Retain a requested valid world in memory until Start. Never accept a caller-supplied return URL as an external destination. Parent help is local panel content. Guards are UX controls only: everything delivered to a client can be inspected, and no confidential resources are protected by these routes.

Use ordinary browser history. Do not repeatedly push history to prevent leaving. Browser Back may leave a world or the application. Route changes dispose audio, animations, and pointer ownership. No navigation or query string includes child data, preferences, or gate answers.

## Input/render/audio flow

1. Scene-scoped DOM handlers normalize keyboard and Pointer Events into typed actions.
2. Ignore UI-control bubbling, duplicate synthetic activations, unsupported keys, and invalid coordinates.
3. Shared input admission drops excess discrete actions and tracks at most five pointers.
4. Current-world logic applies an admitted action within bounded state.
5. React updates the affected scene; CSS/SVG animate transform or opacity within the effect cap.
6. Audio receives a best-effort cue request and either plays immediately within limits or drops it.

Use Pointer Events for mouse/touch/pen and pointer capture only for an active drag. Capture must be released on cancel, pause, resize cancellation, and unmount. No polling loop is necessary for static Animals. Use a single requestAnimationFrame loop only while continuous movement/effects need one. [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

Create/resume the AudioContext directly from Start/Resume user activation. Do not await asset fetches before requesting resume. Lazy-load/decode the small bundled audio set and keep decoded buffers bounded by that fixed inventory. Autoplay denial yields silent play. Gain has one shared master control; stop active sources and invalidate pending callbacks on pause or world exit. [Autoplay behavior](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay).

## Offline strategy

Use `generateSW` with explicit core asset inclusion: HTML, all JS/CSS chunks, SVG/raster illustrations, all required audio formats, icons, manifest, and local help. Default precache extension patterns must be extended to cover audio and any other omitted types. Configure precache size limits intentionally and fail the build if a required asset is excluded. Offline chunks must be cached even when their routes have not yet been visited. [Precache documentation](https://vite-pwa-org.netlify.app/guide/service-worker-precache).

For M1/M4, prove the PWA plugin writes and scans the **actual client output directory produced by the Cloudflare plugin**. Inspect the generated worker and manifest, fetch them from production preview, and run a cold offline journey. Do not assume Vite's default `dist` layout or a particular plugin ordering produces the correct result.

Configuration intent: prompt-style updates, `skipWaiting: false`, `clientsClaim: true`, outdated-cache cleanup enabled, same-origin navigation fallback for app routes, and no broad runtime cache of arbitrary requests. First installation may claim the current page after successful precache. Subsequent workers wait for existing controlled windows to close; the app does not call forced activation or reload. At welcome, show: “Update ready. Close all LittleWorld windows, then reopen.” This uses the browser lifecycle without cross-tab coordination code. [PWA update behavior](https://vite-pwa-org.netlify.app/guide/prompt-for-update).

Readiness requires a controlling active worker for this build and successful checks for every required asset in its revision-aware cache entries. Use Workbox-compatible cache-key resolution, not bare-URL lookup for revisioned resources. Surface preparing/failed/unsupported states; provide retry in parent context. Cache existence is not proof that audio decodes or scenes render, so the release check must exercise all content offline.

Never persist offline readiness as an authoritative flag. A failed preparation keeps an already working installed version usable. Keep versioned assets immutable; revalidate HTML, manifest, and worker script so browsers can discover updates. Retain old caches until the new worker activates. If update installation fails, retain the old active version. A server rollback only affects future network loads/update checks; it does not instantly replace a browser's cached build.

## Cloudflare deployment

Input configuration intent, for the implementation stage:

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "littleworld",
  "compatibility_date": "2026-11-01",
  "assets": {
    "not_found_handling": "single-page-application",
  },
}
```

Omit `main`, custom API routes, bindings, secrets, D1, KV, R2, Durable Objects, and queues. With the Cloudflare Vite plugin, the output asset directory is generated; do not hard-code the standalone-Workers `assets.directory` recipe into this input config. Preview/deploy the generated configuration and built client assets together. Add security headers through the static `_headers` mechanism. [Vite configuration/output](https://developers.cloudflare.com/workers/vite-plugin/tutorial/), [static header handling](https://developers.cloudflare.com/workers/static-assets/headers/).

SPA fallback handles direct `/play/shapes` loads; it does not implement offline support. Verify that missing JS/audio asset requests fail as missing assets rather than receiving HTML, and that app navigation fallback works. [Cloudflare SPA routing](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/).

Use separate preview and production origins; their browser settings/caches are independent. CI should install from the lockfile, run quality checks, build once, and publish that tested artifact. A domain and Cloudflare project are deployment prerequisites, not requirements for the blueprint stage. This document does not create them.

## Alternatives and future change

| Alternative                         | Assessment                                                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Plain Vite + another static host    | Valid fallback if the Cloudflare/PWA compatibility spike fails; needs equivalent HTTPS, headers, SPA routing, and offline validation |
| Cloudflare Pages                    | Technically possible; Workers Assets follows the user's hosting preference and is sufficient                                         |
| React Router Framework Mode / SSR   | No MVP server data or rendering requirement justifies the extra runtime                                                              |
| IndexedDB / D1 / remote content API | No current data requirement; defer rather than build unused adapters                                                                 |
| Native wrapper / kiosk companion    | Separate future project if stronger platform integration becomes a requirement                                                       |
| Canvas / PixiJS / game engine       | Reconsider only with profiling evidence and an accessibility plan                                                                    |

Static output is portable. A self-hosted deployment can serve the same client artifact over HTTPS with SPA fallback, security headers, correct MIME types, and worker scope. No container, server database, or application API is required. Do not maintain a second deployment stack in MVP.
