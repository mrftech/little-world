# LittleWorld blueprint

Version 1.0 · 17 November 2026 · Proposed implementation baseline

Implementation has started from this baseline. See [implementation status](../implementation-status.md) for the running app, actual tooling decisions, verification evidence, and outstanding release work.

## Product decision

Build a small, client-rendered PWA where keyboard presses, clicks, and touches produce calm, understandable responses. Ship **Magic Garden, Animal Discovery, Shape Playground, and Rhythm Room**, in **Explore Mode**. Caregivers start play, adjust local preferences, and end sessions. Children can switch between the four worlds without reading.

Use Cloudflare Workers Assets as static hosting. No custom Worker request handler, HTTP API, database, login, or remote service is needed for this release. Browser Cache Storage holds the offline application; a small localStorage record holds device preferences. Play state lives in memory and disappears on reload.

“Toddler-safe” describes the intended in-app experience. A webpage cannot guarantee containment of the device. Fullscreen is requested by default on Start/Resume, and every world always fills its viewport; OS kiosk, pinning, or Guided Access must be configured separately when stronger containment is needed. See the [technical evidence](06-sources-and-evidence.md).

## Decisions and assumptions

| ID  | Decision                                                                                      | Reason / consequence                                                                  |
| --- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| D01 | Four focused worlds; Explore Mode only                                                         | Shared input and offline behavior support a small, coherent set of activities         |
| D02 | React Router v8 Declarative Mode                                                              | Simple URL routing; no server loaders, actions, SSR, or framework runtime             |
| D03 | React, TypeScript strict mode, Vite, Cloudflare Vite Plugin                                   | Matches the requested frontend and hosting priorities                                 |
| D04 | Tailwind CSS and selected shadcn/ui primitives                                                | Accessible shell and parent controls; custom illustrated play scenes                  |
| D05 | No backend or database, including IndexedDB                                                   | Preferences fit one small local record; no progress or profiles                       |
| D06 | English content for MVP                                                                       | Proposed scope assumption; no birthdate, age selector, or developmental assessment    |
| D07 | Two-second Parents hold opens settings directly; non-timed alternatives; no math check or PIN | Reduces accidental taps with one entry gesture and accessible alternatives            |
| D08 | Offline preparation includes all four worlds                                                 | “Ready offline” has a testable meaning, including audio and lazy chunks               |
| D09 | No analytics, ads, purchases, cloud AI, or third-party runtime assets                         | Keeps play predictable and the data footprint small                                   |
| D10 | SVG/DOM scenes first; no game engine                                                          | Bounded scenes can be accessible and fast without another renderer                    |

These are explicit design choices for review, not claims that the user already approved every detail. English, the world count, and the parent access mechanism can be changed before implementation without changing the architecture. Nothing in this blueprint authorizes expanding into backend features.

## Reading order and ownership

1. [PRD](01-product-requirements.md): what the MVP delivers and what counts as done.
2. [Domain model](02-domain-model-and-business-rules.md): canonical behavior, defaults, limits, and local data lifetime.
3. [Architecture](03-software-architecture.md): how the browser implements that behavior.
4. [UX specification](04-ux-and-experience.md): how people encounter and control it.
5. [Engineering specification](05-engineering-and-quality.md): contracts and release evidence.

If documents conflict, the PRD owns scope, the domain model owns behavior and numeric defaults, architecture owns technical boundaries, UX owns presentation, and engineering owns verification. Correct the conflicting documents before implementing; do not silently choose whichever permits more work.

## Delivery sequence

| Milestone                | Concrete deliverable                                             | Exit evidence                                                                                                |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| M0 — Blueprint           | This document set                                                | Scope, assumptions, acceptance criteria, sources, and implementation boundaries are explicit                 |
| M1 — Foundation          | React SPA, routes, shell, preferences, accessible parent panel   | Clean install/build/typecheck; deep links work; corrupted storage falls back safely                          |
| M2 — Vertical slice      | Garden, shared input admission, bounded effects, audio lifecycle | Keyboard, mouse, touch, mute, reduced motion, and pause tested on one real desktop and one real touch device |
| M3 — Content             | Animals and Shapes using the same shared services                | The first three worlds meet their activity criteria; no duplicate input/audio subsystem                     |
| M3b — Rhythm              | Pentatonic notes and three synthesized instruments               | Rhythm Room uses the same input, audio, mute, volume, and pause services                                     |
| M4 — Offline and hosting | Manifest, full precache, update prompt, static-host preview      | Cold offline reload and every world work; interrupted download and update are tested                         |
| M5 — Release candidate   | Device validation, safety help, accessibility review             | PRD criteria traced to evidence; all release blockers cleared                                                |

This is a sequence, not a calendar estimate. The blueprint was produced before app code. Later implementation evidence is tracked separately; no hosted publishing has been performed.

## Scope control

Future candidates: Discover Mode, optional caregiver prompts, additional worlds, Color Lab, counting, stories, feelings, additional languages, and native packaging. None requires placeholder infrastructure now. No school, institution, class, enrollment, tenancy, administrator console, or content management system is implied by the domain-document template.

Add a backend only when an approved requirement needs shared or synchronized data. Revisit privacy, permissions, retention, and architecture together at that point. Add PixiJS or Canvas only after profiling shows SVG/DOM cannot meet the agreed scene budget.

## Material risks and review items

| Risk                                   | MVP response                                                         | Remaining uncertainty                                              |
| -------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Child exits browser or app             | Honest safety copy; launch-aware fullscreen on Start/Resume; OS help | Device containment depends on OS configuration and device tests    |
| Input floods overwhelm sound/rendering | Shared caps, no event backlog, bounded entities                      | Caps need real-device and caregiver observation                    |
| Offline status overpromises            | Complete-asset check and cold-offline release test                   | Browsers can evict caches; installation is not a storage guarantee |
| Educational claims exceed evidence     | Frame learning as a design hypothesis                                | No measured developmental outcomes yet                             |
| Tooling/plugin incompatibility         | Lock versions after compatibility spike in M1                        | Cloudflare and PWA build-output integration must be proven         |
| Missing or unsuitable media            | Local licensed assets; content review checklist                      | Final illustration, recording, and license inventory still needed  |

The source research is retained as [user-supplied background](../research/source-research.md). Where it proposes a broader release, the explicit MVP scope in this blueprint takes precedence.

## Blueprint verification

All local Markdown links resolve, code fences are balanced, and the preserved source research matches the supplied attachment byte for byte. Scope, defaults, quick mute behavior, parent access, and the offline/update lifecycle have been checked across the five specifications. These document checks do not substitute for the implementation and device evidence listed above.
