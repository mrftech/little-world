# Development notes

Detailed behaviour, build and deployment notes. Start with the [project README](../README.md).

A calm, offline-capable playground for children approximately 2–5 and their caregivers.

The first working MVP is implemented locally: four illustrated worlds (Garden, Animals, Shapes, and Rhythm Room), keyboard/mouse/touch exploration, parent controls, gentle local sound, and offline PWA support. It runs entirely in the browser, with no database, API, account, or analytics service.

Playgrounds fill the entire viewport with compact overlaid controls in portrait and landscape. In browser tabs, Start and Resume request fullscreen by default; if denied, play still fills the browser window. iPhone/iPad browser tabs skip the automatic request, because their fullscreen exits on swipes and quick taps and would keep pausing play; Add to Home Screen gives the app-window presentation there. Installed launches keep their app window mode and native fullscreen is respected without a second Fullscreen API request. Parents retains an explicit Fullscreen action. End play releases element fullscreen; it does not close the installed window.

Hold Parents for two seconds to open settings directly; its custom ring shows progress and resets on interruption. Keyboard/assistive activation and Pause → Parents provide access without a timed gesture or extra challenge. Reset preferences retains a single inline confirmation. Supported secure-context browsers request a keyboard lock for all available keys during fullscreen. Contextual Escape still cancels a shape move or pauses play, and the browser retains its native emergency exit. Denial or missing support leaves normal fullscreen behavior intact.

During active play, single keys including function keys, Pause/Break, Scroll Lock, navigation keys, and modifiers pressed alone produce bounded responses or have their defaults suppressed. Escape keeps its existing behavior. Focused controls retain their keyboard actions, and Pause/Parents use normal keyboard navigation. There are no combination-specific shortcut blockers.

All app controls use the shared, app-styled components in `src/components/ui`: buttons, links, text inputs, switches, sliders, selects, segmented controls, fields, confirmations, and dialogs. Dropdown menus and sliders render custom UI with Radix keyboard/focus behavior. Validation and confirmations stay inside the app. ESLint prevents raw controls and headless-library imports outside this component layer, browser alert/confirm/prompt calls, and native `title` tooltips.

## Run locally

Use Node 22.22+ (tested with Node 24.13.0) and **pnpm 11.6.0**, pinned in `package.json`. This project uses pnpm exclusively; its install guard rejects other package managers. `pnpm-lock.yaml` is the canonical lockfile.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

Open the printed local URL (normally `http://127.0.0.1:5173`). Development mode intentionally does not install a service worker.

For offline play and production behavior:

```sh
pnpm run build
pnpm run preview
```

Open `http://127.0.0.1:5174`, wait for **Ready for offline play**, then try going offline. Build checks verify that all required files, including all sound clips, appear in the generated precache with correct revisions. Application updates never reload active play: a downloaded update applies itself on the welcome screen when no play session, ending transition, or Parents dialog is open, and a window in play follows once it returns there. **Update now** on the welcome screen and closing every LittleWorld window remain as fallbacks. The app also looks for a new version when it returns to view.

## Checks

Parents uses grouped settings, keyboard-accessible Settings/Guide tabs and expandable help. One **Kids / Parents** control stays at the viewport’s top-right in both modes, above overlays and outside scrolling content. Hold it for two seconds to switch either way; the current mode is underlined. There is no separate Start/Resume button inside settings. Escape from Parents keeps an active session paused. See the [Parents UX review](parents-ux-review.md).

An optional [Windows desktop prototype](../desktop/README.md) wraps the same frontend with WebView2. Entering **Kid Mode** automatically enables and awaits Windows protection for function/lock/modifier and other delivered system keys; there is no separate switch. Ordinary typing/navigation retains the existing play handling, and Escape still cancels a shape move or pauses; release and press it again to resume. Run `pnpm run desktop:setup`, `pnpm run desktop:build`, then `pnpm run desktop:start`. Protection starts after explicit play entry and releases while paused or in Parents. Expanded physical-keyboard acceptance is still pending; this native guard does not run in the website/PWA.

Windows packaging and the draft-only GitHub release workflow are described in the [public release readiness checklist](public-release-readiness.md). The current Windows build is not yet published for public download.

Typography uses locally bundled **Nunito 700–800** headings and **Andika 7.000** reading/controls (the modified Latin subsets are named LittleWorld Reading). `Text`, `Heading`, and the shared controls consume semantic type roles from `src/styles/typography.css`. Fonts and license notices are precached for offline play; there are no runtime font-CDN requests. See the [typography research and implementation](typography-research-and-system.md).

Icon/text controls use the shared `ControlLabel` component to align icons to visible capital letters rather than the font's extra line-box space. Native CSS text-box trimming has a font-metric fallback for older browsers; neither path uses per-button icon offsets.

The three committed WOFF2 files total **148.8 KiB**. Normal development/build does not regenerate them or need a font download. Explicit regeneration uses `pnpm run fonts:build`, which verifies pinned author-source hashes, preserves default Latin shaping/hinting, renames the Andika derivatives, and records output hashes/licenses.

```sh
pnpm run typecheck
pnpm run lint
pnpm test
pnpm run build
pnpm run test:e2e:install
pnpm run test:e2e
```

The browser tests use the built Cloudflare preview, desktop and touch viewports, real audio decoding, local headers/network checks, accessibility scans, and cold offline deep links. See [implementation status](implementation-status.md) for evidence and remaining release work.

## Deployment and content

`pnpm run deploy` builds and targets **Cloudflare Workers Assets** using the generated Wrangler configuration. It requires the intended Cloudflare account access. No custom Worker request handler or database bindings are configured. Confirm the production account and hostname with the release owner before deployment; they are not tracked in this repository.

Illustrations and sound effects are local, original source assets. Animal names are spoken by the open-source Kokoro text-to-speech model (voice `af_bella`, Apache 2.0 weights), generated once offline and shipped as small audio files; the app never loads the model. The animal calls are still simple synthesized imitations, to be replaced by real animal recordings. Listening review remains before a public release. See the [asset inventory](asset-inventory.md). The app uses no browser/cloud speech API.

Fullscreen and the Parents hold help inside the app; OS shortcuts and device gestures can still leave it. The normal mouse cursor remains available. The offline Grown-up guide explains installation, browser-owned exit controls, and caregiver setup for Guided Access, Android app pinning, and Windows Assigned Access. Device containment requires external caregiver configuration; the app cannot enable or verify it.

## Blueprint

Start with the [blueprint and delivery plan](blueprint/README.md), then read the five specifications in order.

| Document                                                                              | Purpose                                                                       |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [Product Requirements Document](blueprint/01-product-requirements.md)            | Vision, users, MVP boundaries, learning hypotheses, acceptance criteria       |
| [Domain Model & Business Rules](blueprint/02-domain-model-and-business-rules.md) | Local data, activity behavior, session lifecycle, parent controls, exceptions |
| [Software Architecture Document](blueprint/03-software-architecture.md)          | React SPA, routing, PWA caching, static deployment, technical decisions       |
| [UX & Experience Specification](blueprint/04-ux-and-experience.md)               | Journeys, screens, input behavior, accessibility, visual direction            |
| [Engineering & Quality Specification](blueprint/05-engineering-and-quality.md)   | Privacy, permissions, contracts, budgets, testing, AI coding rules            |
| [Sources and evidence](blueprint/06-sources-and-evidence.md)                     | Official technical references, research limitations, verification status      |

MVP direction: **React + React Router v8 + TypeScript; Vite + Cloudflare Vite Plugin; Tailwind CSS + shadcn/ui; Cloudflare Workers Assets.** Four worlds, Explore Mode, no accounts, no backend, no database.
