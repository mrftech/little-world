# Domain Model & Business Rules

Version 1.0 · 17 November 2026 · Canonical MVP behavior

## Domain boundary

The domain consists of one browser-local playground, its caregiver preferences, an ephemeral play session, and bundled content. There are no institutions, organizations, classrooms, user accounts, roles stored on a server, or tenancy relationships. “Child” and “caregiver” describe interaction contexts, not authenticated identities.

## Concepts and relationships

| Concept         | Fields / meaning                                                          | Lifetime                                                            |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Preferences     | Schema version, muted, volume, reduced motion, reminder duration          | One localStorage record per origin/browser profile                  |
| Session         | Phase, active world, accumulated active-play time, reminder-shown flag    | Memory only                                                         |
| WorldDefinition | Stable world ID, title, illustration, bundled asset IDs                   | Compiled content                                                    |
| WorldState      | Current plants, shapes/selection, animal response, or selected instrument | Current world mount only                                            |
| PlayEntity      | Ephemeral ID, kind, normalized position, appearance                       | Current world only                                                  |
| AssetDefinition | ID, local URL, type, required flag, license reference                     | Build manifest                                                      |
| ParentCheck     | Two operands, current answer, attempt count                               | Current check overlay only                                          |
| OfflineState    | Unsupported, preparing, ready, failed; build identity                     | Derived from worker/cache checks; never trusted solely from storage |

A session has zero or one active world. A world refers to bundled assets, never a remote content record. A play entity belongs to exactly one current world. Preferences apply to every world on that device; they do not represent a child. No session IDs, entity IDs, input history, or parent access record are persisted or transmitted.

```mermaid
flowchart LR
  Preferences --> Session
  Session --> WorldState
  WorldDefinition --> WorldState
  WorldDefinition --> AssetDefinition
  WorldState --> PlayEntity
```

## Preferences and defaults

Storage key: `littleworld.preferences.v1`. Store a JSON object no larger than 2 KiB; write on explicit preference changes, including the quick mute toggle, never per world action. Quick mute updates the same `muted` preference as the parent panel; it cannot change the volume cap.

```ts
type PreferencesV1 = {
  schemaVersion: 1
  muted: boolean // default false
  volume: number // finite 0..0.5, default 0.5 (full)
  reducedMotion: boolean // default false, may only add reduction
  reminderMinutes: 0 | 10 | 15 | 20 // default 0 (off)
  animalView: 'one' | 'meadow' // default 'one'; unknown values fall back to 'one'
}
```

Effective reduced motion is the OS/browser preference OR the stored preference. An app toggle cannot override an OS request for reduced motion. Volume is application gain, not a measurement or limit on device loudness. The UI exposes the permitted gain range as a 0–100% slider, mapping 100% to gain 0.5; default display is 40%. Hardware volume remains under caregiver control.

Read rules: catch access and JSON errors; validate an ordinary object, schema version, field types, finite numeric range, and allowed reminder values. Use a safe default for each invalid field, ignore unknown fields, and do not overwrite an unknown future schema on initial read. A deliberate Save or Reset may replace it. Write failures retain current in-memory settings and show a quiet parent-facing message that changes may not persist.

“Reset preferences” confirms in the parent panel, removes this key, and applies defaults immediately. It does not remove offline assets. Browser/site-data deletion is a separate browser action and can remove both preferences and offline caches. No localStorage use is required for the app to function.

## Session lifecycle

Canonical phases: `welcome`, `choosing`, `playing`, `paused`, `ending`. The parent panel is an overlay over a non-playing phase; it never permits background world input.

| Trigger                                                        | Transition / action                                                                                                                                                                                                                            |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fresh document, including direct world URL                     | Welcome; remember valid intended world in memory; require Start                                                                                                                                                                                |
| Start activation                                               | Attempt audio unlock and launch-aware fullscreen directly in the activation (browser tabs request; installed windows retain their mode); choose intended world or enter chooser; denial of either capability does not block full-viewport play |
| World selection                                                | Playing; initialize clean world state                                                                                                                                                                                                          |
| Switch worlds / return to chooser                              | Dispose world effects/audio and discard its state; next visit starts clean                                                                                                                                                                     |
| Pause, window blur, hidden document, loss of active fullscreen | Paused; clear held keys and pointer capture; stop audio and scheduled effects                                                                                                                                                                  |
| Resume activation                                              | Retry audio and launch-aware fullscreen from this explicit activation; playing if a world is mounted, otherwise choosing                                                                                                                       |
| Open parent settings                                           | Pause first; freeze input and active-play timer; show settings directly                                                                                                                                                                        |
| Close parent panel                                             | Return to paused/welcome context; never automatically resume play                                                                                                                                                                              |
| Parent ends play                                               | Release browser fullscreen; shared wind-down for about five seconds (about three as a still scene with reduced motion), then welcome; discard session/world state                                                                              |
| Reload / browser closes                                        | All ephemeral state is lost; next load is welcome                                                                                                                                                                                              |

On welcome there is no running play timer. Reminders count visible, active world play only, using a monotonic clock; pauses and chooser time do not count. Changing the reminder resets its accumulated time and flag. At the chosen duration, pause once and show a gentle caregiver reminder with Resume and End play. No automatic session termination, alarm, or repeated nagging. End play always remains available through the parent panel.

## Parent access

MVP mechanism: hold Parents continuously for two seconds to open settings immediately. Keyboard/assistive activation and Pause → Parents open the same panel without timing. There is no arithmetic challenge, PIN, or second entry confirmation. Early release, leaving the target, lost pointer capture/focus, hiding the page, fullscreen changes, and navigation cancel progress. Secondary pointers cannot take over; completion fires once.

Fullscreen requests all browser/OS-available keys through feature-detected Keyboard Lock in a secure context. Active play handles individual keys; there are no shortcut-combination blockers. Escape keeps its existing cancel/pause and browser-owned emergency exit behavior. Keep contextual Escape cancellation/pause and browser-owned emergency exit. Missing support or denial must not block play. Release the lock on blur, hidden document, fullscreen exit, End play, and provider teardown; reacquire only on an explicit fullscreen activation. Pending asynchronous completion cannot retain a lock or restore fullscreen after End play.

Automatic Start/Resume/dock calls respect current `standalone`, `minimal-ui`, and `window-controls-overlay` display modes and legacy iOS `navigator.standalone`. Native `fullscreen` display mode also skips a redundant element request, even when `document.fullscreenElement` is null. An existing element fullscreen session may reacquire Escape on Resume. Parent Fullscreen is an explicit override for standalone windows. A skipped automatic request invalidates older pending requests. End play releases element fullscreen and keyboard capture, without closing or changing the installed app's native window mode. Keep the normal pointer, portrait and landscape layouts, and the standalone manifest; no Pointer Lock or landscape restriction.

Parent settings pause play on entry. Closing or hiding the panel returns to the paused or welcome context and never resumes play automatically. A direct `/parents` link, browser history, or reload opens settings directly; there is no approval state or stored credential. Reset preferences keeps one inline confirmation; End play returns to welcome without another confirmation.

The hold reduces accidental taps; a child can learn it, and non-timed alternatives deliberately remain available. It does not verify an adult, authenticate access, establish age or consent, or lock the device. No personal data or saved secret is required.

## Input admission and workload

| Rule                     | Canonical limit / behavior                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| Discrete world actions   | Shared token bucket: capacity 3, refill 6 tokens/second; one admitted action costs one token           |
| Raw key repeat           | Ignore `KeyboardEvent.repeat`; fresh presses still share the bucket                                    |
| Excess input             | Drop immediately; no event queue, delayed reward, or delayed sound                                     |
| Active pointers          | At most 5 tracked pointers; ignore additional pointers until capacity is free                          |
| Continuous movement      | Coalesce to the latest position per pointer per animation frame; does not spawn additional entities    |
| Garden entities          | At most 24 plants; replace the oldest plant on an admitted spawn at capacity                           |
| Shape entities           | At most 12 shapes; replace oldest unselected shape at capacity, otherwise ignore spawn                 |
| Transient visual effects | At most 12; reuse/remove oldest; each finishes within 2 seconds                                        |
| Audio                    | At most 1 composite clip or effect at a time; minimum 300 ms between starts; drop overlapping requests |
| Rhythm notes             | At most 5 synthesized note voices; no queue; stop all voices on mute, pause, or world exit             |
| Animations               | No new work while paused/hidden; dispose on world exit                                                 |

These are conservative product budgets to validate, not clinical safety thresholds. Visual response may occur without sound when the audio limit is reached. Animation and sound are independent consumers of the same admitted action; neither queues its own backlog.

During an active world, single keys delivered to the app produce bounded exploration actions or their existing scene/control action. This includes function keys, Pause/Break, Scroll Lock, navigation keys, and modifiers pressed alone. Suppress default keydown/keyup behavior for handled play keys, including held-key repeats without repeating the action. Ignore modified second keys, IME/composition, dead keys, and unidentified input. Escape retains shape cancellation or pause. Arrow keys move selected shapes without spawning; focused controls retain Tab/Enter/Space behavior. From the scene, Escape opens Pause so keyboard users can reach controls.

The world owns a shared active-play fallback for single keys even when focus is on a toolbar control. It cleans up on pause/world exit and does not intercept Pause/Parents text entry or control navigation. Keyboard Lock is optional and limited to keys allowed by the platform; no Windows-level containment or shortcut-combination guarantee is made.

## World rules

**Garden.** Empty-soil tap spawns at normalized pointer coordinates; a scene play key spawns at the next position in a fixed grid sequence. Three plant designs cycle in a stable order. Activating an existing plant sways/highlights it and requests the gentle garden effect; it does not also spawn a plant. Reduced motion uses immediate appearance and static highlighting. At capacity replace oldest; no error or losing state.

**Animals.** Six fixed animals shown one at a time as a realistic picture with its word, in the order cow → sheep → pig → horse → duck → dog, wrapping at both ends. Activating the picture or the open scene repeats that animal. A one-finger sideways drag on the picture swipes to the next animal (drag left) or the previous one (drag right) once it passes about a fifth of the picture's width or is quick; a shorter drag follows the finger and springs back. The neighbouring animals stand at the edges, each a button named "Next animal: Sheep" or "Previous animal: Dog"; tapping one steps without any drag, and the Left/Right keys step by one. Scrolling the mouse wheel or a trackpad over the scene also steps (down or a left swipe for the next animal), one step per scroll gesture with a short pause between steps; scrolling over the world dock does nothing. The newcomer pops up from behind a bush, like a peekaboo flap, and the neighbours return after it has arrived. With reduced motion the animals simply change. No pinch, rotate, double-tap, two-finger or drag-and-drop gesture is used. Any other scene play key steps forward once the current animal has been shown for 1.2 seconds; earlier presses repeat the current animal. The same animal always requests the same spoken-name clip; there are no animal sounds for now. No hidden random mapping of letters to unrelated names; no promise of teaching letter recognition. Audio can be dropped while another clip is active; the caption and movement still confirm the animal. **Meadow view.** A caregiver chooses between the views with the "All six together" toggle in the play toolbar beside Restart (a pressed state shows the meadow), or in Parents (Animal world, Animals on screen); both set the same saved preference. The toolbar toggle is as easy to tap as Restart and just as harmless: nothing is lost and a second tap switches back. All six friends then stand together in a three-by-two grid (a single row of six on short landscape screens), each a button named like "Pig says oink!" with its word beneath. Tapping a friend calls it, one friend at a time with one caption; a key press or a tap on open meadow calls the next friend in turn, cow first. Nothing moves on its own beyond a short staggered entrance, and swipe and scroll browsing are not used. Screen readers hear the turn after each call ("Pig says oink! Child's turn."). The choice is saved with the other preferences and applies at once; the default stays one friend because the youngest children learn best with fewer things on screen. **Parade (Watch).** A Watch button in the Animals play toolbar, beside the view toggle, starts one pass through the six friends in order, always in the one-friend view (a meadow switches to it). Each friend arrives as usual, shows its name and plays its call, and stays about seven seconds before the next slides in; after the sixth the pass stops on a calm card, "That was all six!", with an Again button, and never loops by itself. Any touch, key press or scroll hands control straight back to the child and keeps the current animal; pausing, Parents, the break reminder, hiding the page, switching view and leaving Animals all stop it, and pressing Watch again stops it too. The calls follow the caregiver's sound setting (the Watch press is the deliberate choice); with sound off the pass is silent with captions. With reduced motion the Watch button is not offered, because the parade is all movement. **Find the animal (optional).** A Find button in the Animals play toolbar starts an untimed listening game for older children; the blueprint's earlier no-quiz rule is relaxed only for this opt-in layer and keeps its spirit: no score, no timer, no wrong answer, no unlocks. A round shows a few friends (two, three or all six, a caregiver setting in Parents, three by default) in a shuffled order and plays one friend's call alone, with no name. A prompt reads "Who says this?" with an ear button that plays the call again. Tapping any friend plays that friend's full name-and-call clip, so a mistaken tap is just another hello; the mystery call then plays again after a short pause. Tapping the right friend plays its clip, lifts it forward while the others step back, and offers Next. No animal is the mystery twice until all six have been, and a game ends after five rounds on a calm "Great listening!" card with Again. Pausing, Parents, the other toolbar tools and leaving Animals all end the game. Call-only clips are named `<animal>-call.mp3`.

**Shapes.** Three palette buttons spawn circle/square/triangle at the next free grid position. Generic scene play keys cycle those kinds; an empty-space tap with no selected shape spawns the next kind at that position. Colors cycle through three reviewed colors independently of shape kind. An entity can be selected and dragged, or selected then placed by tapping empty space. For keyboard placement, focus an entity, activate to select, use arrows to move by 5% of the scene extent, and activate again to finish. Clamp positions to keep the full target visible. Escape cancels an active move to its starting position and otherwise pauses. Clear uses a distinct broom control and removes all shapes without a confirmation dialog. Clearing is an admitted discrete action. No physics, scoring, failure, or correct arrangement.

**Rhythm Room.** Eight labeled notes follow the C-major pentatonic scale (C, D, E, G, A, C, D, E). Tapping a bar plays its note; tapping elsewhere maps horizontal position to a note; a play key advances through notes in order. Marimba, Kalimba, and Chimes use distinct short Web Audio timbres. All actions follow the shared input budget and parent mute/volume settings. At most five synthesized notes sound at once; excess notes are dropped, never queued. No score, timed pattern, failure, or background loop. Reduced motion removes the bar bounce without changing note playback.

Pointer movement must not produce a second click action at the end of a drag. A pointer cancellation releases ownership and restores an unfinished move's start position. One pointer owns a moving shape; another cannot take it over. Multi-touch on empty space follows the shared caps. Positions represent entity centers normalized to the scene; clamping accounts for half the rendered target width/height. Rotation preserves normalized positions and clamps targets within the resized scene.

## Offline and failure rules

“Ready offline” means this build's shell, route chunks, all world visuals, all required audio, manifest, and local help have been precached and verified with an active controlling service worker. It is a current status, not a permanent guarantee: storage may be evicted. Re-evaluate after reload and report failed asset access; do not set an enduring `offlineReady=true` preference.

| Exception                           | Required behavior                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Audio denied or unavailable         | Silent visual play; mute remains available; explicit resume can retry                                              |
| Required asset fails online         | Parent-facing retry; no infinite spinner; offline-ready remains false                                              |
| Optional visual effect unavailable  | Use static local fallback; continue play                                                                           |
| No service worker / storage denied  | Online play with clear “Offline unavailable” status                                                                |
| Connection drops during preparation | Continue already loaded play; preparation failed; retry when online                                                |
| First-ever visit offline            | App cannot load; do not promise this scenario                                                                      |
| Unknown world ID                    | Local friendly not-found screen with chooser/start action                                                          |
| Multiple tabs                       | Independent sessions/settings snapshots; no cross-tab play sync; update waits for every controlled window to close |
| Waiting application update          | No forced activation/reload; welcome explains closing all LittleWorld windows and reopening                        |

All behavioral changes to these rules must update linked PRD criteria and corresponding engineering checks.
