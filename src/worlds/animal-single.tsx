import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { usePlay } from '../app/context'
import { MeadowBush } from '../components/artwork'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import { CALL_VISIBLE_MS, wrap } from './animal-data'
import type { Friend } from './animal-packs'
import {
  getParadeSnapshot,
  PARADE_STEP_MS,
  startParade,
  stopParade,
  subscribeParade,
} from './parade'

/* Design notes, from the research summarised in docs/implementation-status.md:
   one realistic animal at a time, a real voice and a real call, nothing
   competing for attention, and a prompt that brings the grown-up into the
   play. Browsing uses only gestures two-year-olds manage (tap and a one-finger
   sideways drag). Tapping a neighbour is the single-pointer alternative to
   the drag, and the arrow keys work too. A new friend pops up from behind a
   bush, like a peekaboo flap. */

/** A key press moves on only after the current animal has had its moment, so
 * key mashing replays this animal instead of flickering through all six. */
const DWELL_MS = 1200
/** Keep in step with the leave animation in immersive.css. */
const LEAVE_MS = 380
/** A drag counts as a swipe past this share of the picture, or when quick. */
const SWIPE_FRACTION = 0.2
const SWIPE_SPEED = 0.45
const SWIPE_MIN_PX = 40
/** Smaller movements are a tap, larger ones follow the finger. */
const TAP_SLOP = 10
/** Mouse wheel and trackpad: one step per scroll gesture, so a fast spin or
 * trackpad momentum can never flicker through all six animals. */
const WHEEL_STEP_PX = 40
const WHEEL_GESTURE_GAP_MS = 180
const WHEEL_MIN_INTERVAL_MS = 450

type Leaving = { id: number; animal: Friend; dir: 1 | -1; from: number }
type Drag = { pointer: number; x: number; at: number; dx: number; moved: boolean }

function follow(element: HTMLElement, dx: number) {
  element.style.setProperty('--drag-x', `${dx}px`)
  element.style.setProperty('--drag-r', `${Math.max(-12, Math.min(12, dx / 18))}deg`)
}
function release(element: HTMLElement, committed: boolean) {
  if (committed) {
    // The leaving copy carries on from the finger; reset this one instantly.
    follow(element, 0)
    requestAnimationFrame(() => element.removeAttribute('data-dragging'))
  } else {
    element.removeAttribute('data-dragging')
    follow(element, 0)
  }
}

/** `garden` swaps the wording for the Garden's pictures, which are things, not animals. */
export function AnimalSingle({
  friends,
  garden = false,
}: {
  friends: readonly Friend[]
  garden?: boolean
}) {
  const noun = garden ? 'picture' : 'animal'
  const { admit, cue, paused } = usePlay()
  const [index, setIndex] = useState(0)
  const [calling, setCalling] = useState<number | null>(null)
  const [arrival, setArrival] = useState(1)
  const [leaving, setLeaving] = useState<Leaving | null>(null)
  // The arrival after which a parade ended; the calm end card shows until the next move.
  const [doneAt, setDoneAt] = useState<number | null>(null)
  const sequence = useRef(0)
  const moves = useRef(1)
  const shownAt = useRef(0)
  const drag = useRef<Drag | null>(null)
  const wheel = useRef({ total: 0, last: 0, stepped: false, stepAt: 0 })
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const animal = friends[index]
  const previous = friends[wrap(index - 1, friends.length)]
  const next = friends[wrap(index + 1, friends.length)]

  /** Shows an animal and plays its call. `dir` is where the old one leaves:
   * -1 to the left (moving forward), 1 to the right (moving back). */
  const present = (target: number, dir: 1 | -1 = -1, from = 0): boolean => {
    if (!admit()) return false
    const to = wrap(target, friends.length)
    if (to !== index) {
      shownAt.current = performance.now()
      const move = ++moves.current
      setLeaving({ id: move, animal, dir, from })
      clearTimeout(leaveTimer.current)
      leaveTimer.current = setTimeout(() => setLeaving(null), LEAVE_MS)
      setIndex(to)
      setArrival(move)
    }
    const id = ++sequence.current
    setCalling(id)
    cue(friends[to].id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setCalling((current) => (current === id ? null : current))
    }, CALL_VISIBLE_MS)
    return true
  }
  const step = (delta: 1 | -1, from = 0) => present(index + delta, delta === 1 ? -1 : 1, from)
  const callAgain = () => present(index)
  const advance = () => present(performance.now() - shownAt.current < DWELL_MS ? index : index + 1)

  const latestStep = useRef(step)
  useEffect(() => {
    latestStep.current = step
  })
  // ---- Parade: one calm pass through all six, started by the Watch button.
  const { running } = useSyncExternalStore(subscribeParade, getParadeSnapshot)
  const shown = useRef(0)
  const latestPresent = useRef(present)
  useEffect(() => {
    latestPresent.current = present
  })
  // A pass begins on the first friend...
  useEffect(() => {
    if (!running) return
    shown.current = 1
    latestPresent.current(0)
  }, [running])
  // ...moves on every few seconds, and ends on a card after the last.
  useEffect(() => {
    if (!running || paused) return
    const next = setTimeout(() => {
      if (shown.current >= friends.length) {
        stopParade()
        setDoneAt(arrival)
      } else if (latestStep.current(1)) {
        shown.current += 1
      } else {
        stopParade()
      }
    }, PARADE_STEP_MS)
    return () => clearTimeout(next)
  }, [running, paused, arrival, friends.length])
  // Any touch, key or scroll hands control back to the child, and pausing stops it.
  useEffect(() => {
    if (!running) return
    const stop = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-parade-toggle]')) return
      stopParade()
    }
    window.addEventListener('pointerdown', stop, true)
    window.addEventListener('keydown', stop, true)
    window.addEventListener('wheel', stop, { capture: true, passive: true })
    return () => {
      window.removeEventListener('pointerdown', stop, true)
      window.removeEventListener('keydown', stop, true)
      window.removeEventListener('wheel', stop, true)
    }
  }, [running])
  useEffect(() => {
    if (paused) stopParade()
  }, [paused])
  const again = () => {
    setDoneAt(null)
    startParade()
  }

  useEffect(() => {
    if (paused) return
    const onWheel = (event: WheelEvent) => {
      // Only over the scene; pinch-zoom (Ctrl + wheel) is left alone.
      if (event.ctrlKey || !(event.target instanceof Element)) return
      if (!event.target.closest('.animals-surface')) return
      const now = performance.now()
      const state = wheel.current
      if (now - state.last > WHEEL_GESTURE_GAP_MS) {
        state.total = 0
        state.stepped = false
      }
      state.last = now
      if (state.stepped || now - state.stepAt < WHEEL_MIN_INTERVAL_MS) return
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      state.total += delta * scale
      if (Math.abs(state.total) < WHEEL_STEP_PX) return
      state.stepped = true
      state.stepAt = now
      latestStep.current(state.total > 0 ? 1 : -1)
      state.total = 0
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    return () => window.removeEventListener('wheel', onWheel)
  }, [paused])

  useEffect(() => {
    // A pack is small; fetching ahead keeps every step instant.
    for (const friend of friends) new Image().src = `/animals/${friend.id}.webp`
    return () => {
      clearTimeout(timer.current)
      clearTimeout(leaveTimer.current)
    }
  }, [friends])

  return (
    <>
      <WorldSurface
        name={garden ? 'Magic Garden' : 'Animal Discovery'}
        className="animals-surface"
        // A tap on the open scene calls this animal again; a key moves on.
        onExplore={(point) => (point ? callAgain() : advance())}
        onSceneKey={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return false
          event.preventDefault()
          step(event.key === 'ArrowRight' ? 1 : -1)
          return true
        }}
      >
        <div className="animal-viewer">
          <div className="animal-stage">
            <Button
              variant="plain"
              className="animal-peek animal-peek-previous"
              aria-label={`Previous ${noun}: ${previous.name}`}
              onPointerUp={(event) => {
                if (event.button === 0) step(-1)
              }}
              onClick={(event) => {
                if (event.detail === 0) step(-1)
              }}
            >
              <img
                key={arrival}
                src={`/animals/${previous.id}.webp`}
                alt=""
                width={560}
                height={500}
                draggable={false}
              />
            </Button>
            <Button
              variant="plain"
              className="animal-peek animal-peek-next"
              aria-label={`Next ${noun}: ${next.name}`}
              onPointerUp={(event) => {
                if (event.button === 0) step(1)
              }}
              onClick={(event) => {
                if (event.detail === 0) step(1)
              }}
            >
              <img
                key={arrival}
                src={`/animals/${next.id}.webp`}
                alt=""
                width={560}
                height={500}
                draggable={false}
              />
            </Button>
            {leaving && (
              <span
                className="animal-leaving"
                key={`leave-${leaving.id}`}
                aria-hidden="true"
                style={
                  {
                    '--from': `${leaving.from}px`,
                    '--from-r': `${Math.max(-12, Math.min(12, leaving.from / 18))}deg`,
                    '--dir': leaving.dir,
                  } as CSSProperties
                }
              >
                <img
                  src={`/animals/${leaving.animal.id}.webp`}
                  alt=""
                  width={560}
                  height={500}
                  draggable={false}
                />
              </span>
            )}
            <Button
              variant="plain"
              className={`animal-portrait-button ${calling ? 'animal-calling' : ''}`}
              aria-label={animal.greeting}
              onPointerDown={(event) => {
                if (event.button !== 0) return
                event.currentTarget.setPointerCapture(event.pointerId)
                drag.current = {
                  pointer: event.pointerId,
                  x: event.clientX,
                  at: performance.now(),
                  dx: 0,
                  moved: false,
                }
              }}
              onPointerMove={(event) => {
                const current = drag.current
                if (!current || current.pointer !== event.pointerId) return
                const dx = event.clientX - current.x
                if (!current.moved && Math.abs(dx) < TAP_SLOP) return
                current.moved = true
                current.dx = dx
                event.currentTarget.setAttribute('data-dragging', '')
                follow(event.currentTarget, dx)
              }}
              onPointerUp={(event) => {
                const current = drag.current
                if (!current || current.pointer !== event.pointerId) return
                drag.current = null
                const element = event.currentTarget
                if (!current.moved) {
                  if (event.button === 0) callAgain()
                  return
                }
                const width = element.getBoundingClientRect().width
                const speed = Math.abs(current.dx) / Math.max(1, performance.now() - current.at)
                const far =
                  Math.abs(current.dx) > width * SWIPE_FRACTION ||
                  (speed > SWIPE_SPEED && Math.abs(current.dx) > SWIPE_MIN_PX)
                release(element, far && step(current.dx < 0 ? 1 : -1, current.dx))
              }}
              onPointerCancel={(event) => {
                if (drag.current?.pointer !== event.pointerId) return
                drag.current = null
                release(event.currentTarget, false)
              }}
              onClick={(event) => {
                if (event.detail === 0) callAgain()
              }}
            >
              <span className="animal-portrait" key={animal.id}>
                <span className="animal-bob" key={calling ?? 0}>
                  <img
                    src={`/animals/${animal.id}.webp`}
                    alt=""
                    width={560}
                    height={500}
                    draggable={false}
                  />
                </span>
              </span>
            </Button>
            <span className="animal-bush" key={`bush-${arrival}`} aria-hidden="true">
              <MeadowBush />
            </span>
          </div>
          <div className="animal-centre">
            <Text as="span" variant="child-word" className="animal-name">
              {animal.name}
            </Text>
            <Text variant="support" className="animal-together">
              {animal.together}
            </Text>
            <div className="animal-dots" aria-hidden="true">
              {friends.map((friend) => (
                <span
                  key={friend.id}
                  className={
                    friend.id === animal.id ? 'animal-dot animal-dot-current' : 'animal-dot'
                  }
                />
              ))}
            </div>
          </div>
        </div>
        {calling && (
          <Text
            as="span"
            key={calling}
            variant="feedback"
            className="animal-feedback"
            aria-hidden="true"
          >
            {animal.greeting}
          </Text>
        )}
        {doneAt === arrival && !running && (
          <div className="scene-card">
            <Text as="span" variant="feedback" role="status">
              That was everyone!
            </Text>
            <Button
              variant="soft"
              onPointerUp={(event) => {
                if (event.button === 0) again()
              }}
              onClick={(event) => {
                if (event.detail === 0) again()
              }}
            >
              Again
            </Button>
          </div>
        )}
      </WorldSurface>
      <Text
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {calling
          ? animal.greeting
          : `${animal.name}, ${noun} ${index + 1} of ${friends.length}. Tap it to hear it. Swipe it sideways, tap the ${noun} beside it, scroll, or use the arrow keys for another.`}
      </Text>
    </>
  )
}
