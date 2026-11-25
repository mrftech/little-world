# UX & Experience Specification

Implementation refinement: the [Parents UX review](../parents-ux-review.md) specifies one viewport-anchored Kids / Parents control shared across normal, paused and parent views. A two-second pointer hold switches either direction; keyboard/assistive activation switches directly. The control remains in the active focus layer above overlays and outside scrolling settings, with both labels visible and current mode marked. There is no separate Start/Resume mode button in settings. Native acknowledgement, failure/cancellation, contextual Escape, sound preview, tabs, reset and device help follow that contract.

Version 1.0 · 17 November 2026 · Proposed interaction and visual direction

## Experience principles

Play should be understandable before it is impressive. Use consistent responses, a small set of large objects, warm illustrations, and quiet transitions. Give children agency without scores, urgent tasks, reward loops, punitive errors, or compulsory speech. Caregivers should always be able to lower stimulation.

Treat reading as optional during play. Pair icons with labels for caregivers and assistive technologies, but make the primary action visually clear. Provide a complete silent experience and a complete non-dragging experience. Default interaction needs no onboarding carousel or child profile.

## Information architecture

```text
Welcome / caregiver start
  Start → World chooser
    Magic Garden
    Animal Discovery
    Shape Playground
    Rhythm Room
  Parents hold / keyboard activation → parent panel
    Sound and motion
    Session reminder
    Offline status / retry
    Device-safety help and privacy information
    Reset preferences
    End play / return
```

Play worlds occupy the entire viewport, edge to edge. No marketing header, page title row, bordered activity card, footer, mode label, or helper paragraph reserves space around the scene. Small floating controls provide the current world/chooser, scene restart, mute, pause, and Parents; a compact bottom dock switches directly between Garden, Animals, Shapes, and Rhythm. Names and instructions remain available to assistive technology. Volume, motion, reminder, preference reset, and End play sit in the parent panel. Quick mute can toggle the saved mute preference without changing volume.

## Main journeys

**First use.** Caregiver sees the welcome screen and Start. Start directly attempts audio unlock, then opens the chooser or intended deep-linked world. Browser-tab launches request fullscreen from this activation. Installed app windows retain their display mode; native fullscreen is respected without a second element fullscreen request. Match current display-mode media features at each activation, with the legacy iOS standalone signal as a fallback. Browsers may deny or lack the API; the scene still fills the entire viewport. Offline preparation never blocks available online play. Installation stays optional and is the preferred everyday launch when available. Keep both orientations and the normal mouse pointer; no Pointer Lock or virtual cursor.

**Child play.** Child chooses a world and immediately enters its full-screen scene. Garden is an open landscape, Animals is a farm with six directly playable friends, Shapes is a full-screen canvas with a floating palette, and Rhythm Room is a row of eight playable notes with three instrument choices. Explanatory content belongs in parent help, not around the play area. Each admitted action has visual feedback. The world dock switches directly between activities; activating the current world restarts its scene.

**Parent adjustment.** Hold Parents for two seconds; a custom ring fills from elapsed time. Release or interruption resets it. Completion opens paused settings directly, without a math question or further confirmation. Keyboard/assistive activation and Pause → Parents open the same panel without a timed gesture. The panel provides sound, motion, reminder, preparation status, and help. Changes apply immediately and attempt local persistence. Reset preferences has one inline confirmation; End play returns to welcome directly. Closing the panel returns to pause; Resume is explicit.

**Background and return.** Switching apps, hiding the page, losing focus, or leaving active element fullscreen pauses and stops sound. Explicit Resume retries audio and the launch-aware display policy; merely returning does neither. World switches use that same policy. A caregiver may explicitly request fullscreen from parent settings, including from an installed standalone window. Closing parent UI still requires Resume. End play releases element fullscreen and Keyboard Lock, leaving the installed window open.

**Finish.** A caregiver selects End play in the parent panel. New play inputs stop and a shared wind-down fills the viewport: the sun sets, the moon and stars appear, and a card reads “The little world is going to sleep.” with that world's off-screen suggestion, such as finding a real leaf. It lasts about five seconds, or about three as a still dusk scene with reduced motion, then returns to welcome. The wind-down is world-agnostic; each world supplies only its suggestion. No replay countdown, guilt text, or autoplay restart.

**Offline return.** A previously prepared build opens at welcome without internet. Start and all four worlds work. Installation is optional and does not substitute for preparation. If a needed asset is missing, show a quiet parent notice and retry guidance rather than claiming the world is fully available offline.

## Screen specification

| Screen                        | Essential content and controls                                             | States                                                                       |
| ----------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Welcome                       | Name, Start, current mute indication, Parents, small caregiver status area | Loading, preparing offline, ready, failed/retry, unsupported, update waiting |
| Chooser                       | Four illustrated cards, mute, pause, Parents                               | Ready; valid deep-link intent goes to its world after Start                  |
| Garden                        | Large soil area; bounded plants; shared play controls                      | Idle, growing, selected/highlighted plant, paused                            |
| Animals                       | Six stable animal targets with labels and highlights                       | Idle, response, audio unavailable, paused                                    |
| Shapes                        | Three shape palette buttons, scene, broom, shared controls                 | Idle, selected shape, moving, paused                                         |
| Rhythm Room                   | Eight note bars, three instrument choices, shared controls                 | Ready, note playing, instrument selected, muted, paused                      |
| Pause                         | Large Resume, chooser option, Parents, mute                                | Manual pause, focus/visibility pause, reminder                               |
| Parent panel                  | Sound/motion/reminder, local status, help, reset preferences, End play     | Saving locally, write failure, offline retry                                 |
| Not found / recoverable error | Friendly message, welcome/chooser action                                   | Invalid URL, scene failure, unavailable asset                                |

On play and chooser screens, no external links, store buttons, social sharing, browser permission prompts, install nags, or update dialogs. Parent help includes the essential containment explanation locally, with optional official help links opened only by a deliberate caregiver action. Pause before any such external navigation.

## Visual direction

Use soft nature-inspired scenes and a restrained palette: warm cream background, dark ink text, leaf green primary controls, and small terracotta/sky accents. Suggested starting tokens: background `#FFF9ED`, ink `#24352A`, primary `#315B43`, focus `#2457C5`. Validate contrast in the implemented combinations; these colors are direction, not a pre-certified palette.

Use rounded forms, generous spacing, friendly static illustrations, and locally bundled Nunito headings with Andika reading/control text and system fallbacks. The selected Warm + clear typography system is implemented through shared Text/Heading components and semantic roles; see the [typography system](../typography-research-and-system.md). Keep parent UI visually quiet and readable. shadcn primitives provide behavior for dialogs and form controls; they do not determine the visual style of the learning worlds.

Every app-owned interactive control must come from the reusable `src/components/ui` layer and use the LittleWorld visual style. Use custom dropdown menus, slider tracks/thumbs, switches, inputs, segmented controls, dialogs, and inline confirmations. Do not expose browser-default selects, range inputs, pickers, validation bubbles, alert/confirm/prompt dialogs, or `title` tooltips. Keep semantic HTML and accessible keyboard/focus behavior within the shared components. Browser/OS fullscreen, permissions, navigation, and device chrome remain controlled by the platform.

| Element                      | Product target                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| World cards                  | At least 96×96 CSS px; image and short label                                                   |
| Primary child controls       | At least 64×64 CSS px; at least 12 px separation                                               |
| All other essential controls | At least 48×48 CSS px touch area                                                               |
| Playable entity target       | At least 64×64 CSS px where layout permits; generous non-overlapping hit zones                 |
| Body / parent text           | At least 16 px; support 200% text zoom without lost controls                                   |
| Response onset               | Immediate visual state within engineering latency budget                                       |
| Motion                       | Brief transform/opacity changes; no flashing, screen shake, or perpetual celebratory particles |

These are product sizes, intentionally above WCAG's minimum target-size criterion; they are not quoted WCAG requirements. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

## Input behavior and accessibility

| Input                           | Behavior                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mouse / pen                     | Click to activate; shapes support drag and select-then-place                                                                                                                   |
| Touch                           | Same semantics through Pointer Events; at most five active pointers; no hover requirement                                                                                      |
| Keyboard                        | Single delivered keys explore or perform a scene/control action; focused controls keep Tab/Enter/Space; arrows move selected shapes; Escape opens Pause for control navigation |
| Assistive technology activation | Semantic button click produces the same action once; do not depend solely on pointerdown                                                                                       |
| Escape                          | Cancel active shape move; otherwise pause when delivered; feature-detected Keyboard Lock for all available keys preserves the browser's native emergency exit                  |

Focus management must distinguish the world surface from controls inside it. A focused animal or toolbar button receives its normal activation and must not also trigger generic scene key handling. Expose plants/shapes/animals as labeled semantic controls with decorative SVG hidden from the accessibility tree. Maintain focus when an entity is replaced; move it to the scene or next logical control if the focused item is removed.

World entry focuses a labeled scene region with a concise optional instruction. Parent dialogs focus their heading or answer field, contain focus while open, allow cancel, and return focus to the launching control. After route changes, announce the new world title once. Do not announce every random input through a live region; that creates another overload channel. Meaningful object labels remain available on focus.

Honor `prefers-reduced-motion` and the parent reduction setting. Replace growth/sway with a static state change, remove decorative drift, and eliminate long movement transitions. Nothing depends on movement or audio alone. [Reduced-motion API](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion).

Use `touch-action: none` only inside the direct-manipulation scene and on the hold button where necessary. Preserve browser zoom and ordinary scroll in parent/help content; do not set `user-scalable=no` or disable shortcuts globally. Safe-area insets and dynamic viewport height must keep controls away from notches and system navigation edges. Both orientations are supported; do not require orientation lock.

The hold primitive drives one scoped CSS progress value from `requestAnimationFrame`, without a React render per frame. Announce start, cancellation, and completion, never percentages on every frame. The ring is functional feedback and has no looping decoration or animated reset. Browser fullscreen/Keyboard Lock hints and native emergency-exit timing remain browser-owned; do not draw an app progress meter claiming to match them.

At 360×640, stack chooser cards; within play, Animals shows one large animal picture with its neighbours standing at the screen edges; the picture is dragged sideways to browse. At 640×360 and larger viewports, adapt the positions and object sizes while keeping the scene equal to the full viewport. No play-page scrolling is needed. Floating controls respect safe-area insets. Parent content can scroll internally and reflow for text zoom. All existing entities remain within the scene after resize.

## Caregiver copy and safety help

Use plain distinctions:

- “Play safely inside LittleWorld” describes bounded input, sound, and links.
- “Fullscreen gives more room to play. It does not lock this device.”
- “Parents check helps prevent accidental setting changes. It is not a password.”
- “Ready offline on this browser. Clearing site data may remove downloaded play.”
- “Sound couldn't start. You can keep playing quietly.”
- “Your browser couldn't save this change. It will work until this page closes.”

Local help includes installation and launch behavior, browser-owned fullscreen exit UI, and offline summaries of iPhone/iPad Guided Access, Android app pinning with screen-lock verification, and Windows Assigned Access on supported editions. Explain that a kiosk launch alone does not configure Windows restrictions. The app does not enable these features, verify their configuration, or display “device secured.” Official help links open only on deliberate caregiver activation and require internet. Setup references are in [sources](06-sources-and-evidence.md). For a personal work computer, explain that fullscreen and the Parents hold leave OS shortcuts available and suggest a separate user session or administrator-approved kiosk setup.

## Prototype and review checklist

Before visual implementation is considered complete, review welcome, chooser, each world, mute, pause, parent settings, reduced motion, offline preparation failure, and an update-ready notice. Test a caregiver's ability to start, mute, pause, find help, and end a session without coaching. Test the child-facing interactions with caregiver supervision; do not treat a polished prototype as evidence of educational benefit.

This document specifies the experience. It does not create a Figma file, artwork, or running prototype.
