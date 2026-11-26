# Product Requirements Document

Version 1.0 · 17 November 2026 · Proposed MVP

## Vision and problem

LittleWorld gives young children a calm digital place to explore cause and effect using the inputs already available on a family device. A key press grows a flower; an animal responds when touched; a shape can be placed and moved. Responses remain recognizable and consistent even when input is chaotic.

Caregivers need a quick start, manageable sound and motion, and truthful guidance about device protection. They should not need an account, network connection after preparation, or a settings tutorial before the child can play.

## People and context

| Person                               | Need                                                    | Design implication                                                        |
| ------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------- |
| Child, approximately 2–3             | Immediate cause and effect, large targets, no reading   | Every world has useful tap/press play with no required dragging           |
| Child, approximately 3–5             | More deliberate exploration and arranging               | Shapes allow placement and movement without scores or failure             |
| Caregiver                            | Quick setup, sound control, pauses, clear exit          | Start screen and protected parent panel; preferences stay on that browser |
| Child or caregiver with access needs | Keyboard operation, visual alternatives, reduced motion | No sound-only instruction or drag-only function                           |

Age ranges are design context, not assessments, eligibility gates, or a promise of suitability for every child. The MVP records no age or identity. Intended use is caregiver-supported exploration on a household device; institutional workflows are outside scope.

## Goals and success measures

1. A caregiver can reach playable Garden from the welcome screen in two primary activations: Start, then Garden.
2. All worlds remain usable with mouse, touch, or keyboard; input floods do not create unbounded work.
3. All core play, parent controls, and local help work offline after successful preparation.
4. A caregiver can immediately mute and pause; backgrounding stops play sounds.
5. The product invites exploration without ads, pressure, scores, or external child-facing navigation.

Learning hypotheses: consistent growth may support cause-and-effect exploration; animal pictures paired with names and sounds may support association; manipulating recognizable shapes may support spatial exploration. These are hypotheses to evaluate with caregivers, not validated teaching outcomes.

Evaluate usefulness through a small, voluntary caregiver observation exercise: can the child initiate an effect, repeat it intentionally, select a different animal, or move a shape with their preferred input? Record only non-identifying summary notes outside the app with appropriate permission. Do not add telemetry, time-on-app targets, retention streaks, or child scoring to implement this evaluation.

## MVP scope

| ID   | Capability                           | Release behavior                                                                                                                                                                                                             |
| ---- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR01 | Start and world chooser              | Caregiver Start enables the session and attempts audio; four illustrated world cards                                                                                                                                         |
| FR02 | Magic Garden                         | Tap empty soil or press a play key to grow one plant; activating a plant produces a gentle response                                                                                                                          |
| FR03 | Animal Discovery                     | Realistic animals shown one at a time with locally bundled spoken-name clips (no animal sounds yet); tap repeats, a sideways drag or a tap on a neighbour steps, arrow keys step; a caregiver setting shows all six together |
| FR04 | Shape Playground                     | Circle, square, triangle; spawn, move, and clear; drag has tap-and-place and keyboard equivalents                                                                                                                            |
| FR05 | Rhythm Room                          | Eight pentatonic notes; choose Marimba, Kalimba, or Chimes; tapping blank space and play keys also make music                                                                                                                |
| FR06 | Shared input and stimulation control | Same input admission rules, entity caps, mute, volume, and pause behavior across worlds; bounded note polyphony                                                                                                              |
| FR07 | Parent panel                         | Two-second Parents hold with non-timed alternatives, opens settings directly; volume, mute, reduced motion, reminder setting, local reset, help, end play                                                                    |
| FR08 | Accessible calm play                 | Large controls, meaningful labels, no forced sound, reduced motion, keyboard alternatives                                                                                                                                    |
| FR09 | Offline PWA                          | Manifest and complete core precache; preparation status and retry; no installation requirement for online play                                                                                                               |
| FR10 | Lifecycle                            | Pause/resume; background pause; state reset on reload; browser-tab Start/Resume request fullscreen; installed windows retain their display mode; full-viewport fallback if denied                                            |
| FR11 | Privacy and containment guidance     | No identifying data or sensor/device permission requests; optional fullscreen/keyboard capability for available keys with denial fallback; plain explanation of browser/OS boundaries                                        |

Explore Mode is the only mode. Caregivers may naturally play alongside the child; there is no separate Play Together workflow in this release.

## Activity content

| World   | Initial content                                  | Consistent learning connection                                                  | Excluded complexity                                                                                                  |
| ------- | ------------------------------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Garden  | Three plant illustrations in several calm colors | Input visibly produces growth; same plant interaction repeats the same effect   | Water/sun growth simulation, tasks, counting, physics                                                                |
| Animals | Cow, sheep, pig, horse, duck, dog                | Same animal always has the same name                                            | Scores, timed quizzes, random unrelated noises, animal unlocks; an optional untimed Find the animal layer is allowed |
| Shapes  | Circle, square, triangle in three colors         | Stable shapes can be placed, selected, and moved                                | Physics towers, snapping puzzles, correctness checking                                                               |
| Rhythm  | Eight C-major pentatonic notes; three timbres    | Taps and keys produce immediate, harmonious cause-and-effect sound and movement | Scores, timed sequences, wrong notes, looping background music                                                       |

Each animal activation plays one reviewed clip: the spoken English name, no longer than three seconds. Animal sounds are planned for later. Visual response starts immediately; audio may be unavailable or deliberately suppressed. Shapes need no recorded speech. Garden uses a short gentle local effect.

## Non-goals

- Accounts, child profiles, birthdates, authentication, device syncing, databases, APIs, or server processing.
- Schools, institutions, classes, subscriptions, payments, advertisements, social features, or leaderboards.
- Saved artwork, progress histories, developmental reports, personalized curricula, or AI-generated content.
- Browser/OS lockdown, kiosk provisioning, native wrappers, or a guarantee against system shortcuts.
- Additional worlds beyond Rhythm Room, Discover Mode, multilingual narration, continuous background music, or cloud speech.

## Acceptance criteria

| ID   | Pass condition                                                                                                                                                                                                                                                            | Evidence                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| AC01 | Fresh load presents welcome; Start and one world selection reach play; direct play links also require Start after reload                                                                                                                                                  | Browser journey test                                                                             |
| AC02 | Garden grows one plant per admitted spawn, stays within 24 plants, and remains responsive at the cap                                                                                                                                                                      | World test + flood test                                                                          |
| AC03 | All six animals have correct visual identity, name, and reviewed composite audio; repeated activation is consistent                                                                                                                                                       | Content review + audio lifecycle test                                                            |
| AC04 | All three shapes can be spawned, moved, and cleared with pointer and keyboard; tap-and-place works without dragging                                                                                                                                                       | Interaction test on desktop and touch                                                            |
| AC05 | Key repeat, rapid clicks, and five simultaneous pointers cannot exceed shared caps or create delayed sound bursts                                                                                                                                                         | Stress evidence against domain rules                                                             |
| AC06 | Mute is available during play; volume never exceeds its application cap; pause/backgrounding stops sound and requires explicit resume                                                                                                                                     | Audio lifecycle test + real-device check                                                         |
| AC07 | A completed hold opens settings directly without a challenge; keyboard/assistive and Pause → Parents paths work without timing; close/hide returns to pause or welcome                                                                                                    | Parent journey and lifecycle tests                                                               |
| AC08 | Defaults persist on a normal reload; unavailable or invalid localStorage permits play using safe defaults                                                                                                                                                                 | Storage tests                                                                                    |
| AC09 | After “Ready offline,” close/reopen offline at `/`, then visit every world and parent help; all core visuals and clips work                                                                                                                                               | Production-build offline test                                                                    |
| AC10 | Failed preparation never displays “Ready offline”; retry recovers; first-ever offline visit is documented as unavailable                                                                                                                                                  | Interrupted-cache test                                                                           |
| AC11 | Update download never reloads active play; an idle welcome window applies a waiting update itself, at most one automatic attempt per minute, and offers Update now as a fallback; only that window reloads; closing all LittleWorld windows and reopening also applies it | Two-version, two-tab update test                                                                 |
| AC12 | All critical controls work by keyboard; motion preference is honored; parent dialogs return focus; sound is never the sole cue                                                                                                                                            | Accessibility checks + manual review                                                             |
| AC13 | Every world fills the viewport edge to edge without page margins, title rows, footers, or scrollbars at 360×640, 640×360, desktop, and 3840×2160; compact overlaid controls remain reachable; browser-tab Start requests fullscreen; installed mode is respected          | Viewport geometry/screenshots + actual fullscreen lifecycle and denial tests                     |
| AC14 | Network inspection finds no analytics, third-party runtime assets, user submissions, or child-data requests                                                                                                                                                               | Deployed-preview request audit                                                                   |
| AC15 | Parent help distinguishes in-app handling, fullscreen, and OS protection; supported device matrix has documented results                                                                                                                                                  | Copy review + manual safety matrix                                                               |
| AC16 | Production asset, input-latency, and frame-time budgets pass on named reference devices                                                                                                                                                                                   | Engineering budget report                                                                        |
| AC17 | Parents hold shows progress, cancels on interruption, completes once, and opens settings directly; keyboard/assistive activation and Pause → Parents use the same panel without timing                                                                                    | Hold-state unit tests + mouse/native-touch/keyboard browser tests                                |
| AC18 | Fullscreen requests Keyboard Lock for all available keys when available; denial is harmless, lifecycle exit releases it, and late completions do not retain locks or restore ended fullscreen                                                                             | Adapter race tests + fullscreen integration; native emergency exit reviewed on physical browsers |
| AC19 | Rhythm Room offers eight labeled pentatonic notes and three timbres; bars, open-scene taps, and keyboard play produce notes; mute, volume, reduced motion, and pause apply without a note backlog                                                                         | Note playback, preference, accessibility, and responsive viewport review                         |

## Dependencies and readiness

Final local illustrations and recordings need rights clearance, a license inventory, and human content review. Release testing needs access to Windows desktop, an Android touch device, and an iPhone/iPad. Browser emulation alone is insufficient for audio, installation, gestures, and device containment guidance.

Technical recommendations were checked against official documentation on 17 November 2026; see [sources](06-sources-and-evidence.md). Application verification performed after this blueprint is recorded in [implementation status](../implementation-status.md). A source-code blueprint cannot establish educational effectiveness or guarantee containment.
