import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { usePlay } from '../app/context'
import { ShapeArtwork } from '../components/artwork'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import type { ShapeKind } from '../domain/rules'
import {
  ALL_SHAPES,
  COLOR_VALUES,
  cueName,
  shapeCue,
  type ColorId,
  type ShapeMode,
} from '../domain/shapes'

/* Two puzzles that share one way of playing. Every piece is a shape that can be
   dragged, or picked up and then put down, onto a dashed outline of the same
   shape. A piece that does not fit simply floats back; nothing is ever wrong or
   lost, and there is no timer or score. "Match" fills a few outlines; "Build" fills
   the outlines of a picture (a house, a robot, a flower, a rocket). When every
   outline is filled the puzzle says "Well done!" and the next one begins. */

type Slot = {
  id: number
  kind: ShapeKind
  colorId: ColorId
  /** Centre and width as a percentage of the square picture area. */
  x: number
  y: number
  size: number
  /** Degrees; used to stand a rectangle or oval upright. */
  rotate?: number
}
type Puzzle = { title: { en: string; bn: string }; slots: Slot[] }

/** A small seeded shuffle, so a puzzle looks the same every time it is drawn. */
function seeded(seed: number) {
  let state = seed >>> 0 || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

const COLORS_FOR_MATCH: ColorId[] = ['orange', 'blue', 'yellow', 'green', 'purple', 'pink', 'red']

function matchPuzzle(round: number): Puzzle {
  const random = seeded(round * 7919 + 13)
  const count = [2, 3, 3, 4, 4][Math.min(round, 4)]
  const kinds = shuffle(ALL_SHAPES, random).slice(0, count)
  const colors = shuffle(COLORS_FOR_MATCH, random)
  const spots: [number, number][] =
    count === 2
      ? [
          [30, 50],
          [70, 50],
        ]
      : count === 3
        ? [
            [20, 50],
            [50, 50],
            [80, 50],
          ]
        : [
            [30, 30],
            [70, 30],
            [30, 70],
            [70, 70],
          ]
  const size = count === 4 ? 30 : count === 3 ? 28 : 34
  return {
    title: { en: 'Match the shapes!', bn: 'আকারগুলো মেলাও!' },
    slots: kinds.map((kind, id) => ({
      id,
      kind,
      colorId: colors[id],
      x: spots[id][0],
      y: spots[id][1],
      size,
    })),
  }
}

/** Pictures made of shapes. Pieces of one kind share a colour inside a picture. */
const PICTURES: Puzzle[] = [
  {
    title: { en: 'Build a house!', bn: 'একটা বাড়ি বানাও!' },
    slots: [
      { id: 0, kind: 'square', colorId: 'yellow', x: 50, y: 68, size: 44 },
      { id: 1, kind: 'triangle', colorId: 'red', x: 50, y: 34, size: 54 },
      { id: 2, kind: 'rectangle', colorId: 'brown', x: 50, y: 78, size: 22, rotate: 90 },
      { id: 3, kind: 'circle', colorId: 'blue', x: 34, y: 70, size: 11 },
      { id: 4, kind: 'circle', colorId: 'blue', x: 66, y: 70, size: 11 },
    ],
  },
  {
    title: { en: 'Build a robot!', bn: 'একটা রোবট বানাও!' },
    slots: [
      { id: 0, kind: 'square', colorId: 'green', x: 50, y: 26, size: 32 },
      { id: 1, kind: 'rectangle', colorId: 'blue', x: 50, y: 58, size: 44, rotate: 90 },
      { id: 2, kind: 'circle', colorId: 'orange', x: 42, y: 24, size: 9 },
      { id: 3, kind: 'circle', colorId: 'orange', x: 58, y: 24, size: 9 },
      { id: 4, kind: 'rectangle', colorId: 'purple', x: 22, y: 58, size: 22 },
      { id: 5, kind: 'rectangle', colorId: 'purple', x: 78, y: 58, size: 22 },
    ],
  },
  {
    title: { en: 'Build a flower!', bn: 'একটা ফুল বানাও!' },
    slots: [
      { id: 0, kind: 'circle', colorId: 'yellow', x: 50, y: 36, size: 17 },
      { id: 1, kind: 'oval', colorId: 'pink', x: 50, y: 17, size: 24, rotate: 90 },
      { id: 2, kind: 'oval', colorId: 'pink', x: 50, y: 55, size: 24, rotate: 90 },
      { id: 3, kind: 'oval', colorId: 'pink', x: 31, y: 36, size: 24 },
      { id: 4, kind: 'oval', colorId: 'pink', x: 69, y: 36, size: 24 },
      { id: 5, kind: 'rectangle', colorId: 'green', x: 50, y: 82, size: 34, rotate: 90 },
    ],
  },
  {
    title: { en: 'Build a rocket!', bn: 'একটা রকেট বানাও!' },
    slots: [
      { id: 0, kind: 'oval', colorId: 'blue', x: 50, y: 52, size: 56, rotate: 90 },
      { id: 1, kind: 'triangle', colorId: 'red', x: 50, y: 20, size: 26 },
      { id: 2, kind: 'triangle', colorId: 'red', x: 31, y: 72, size: 18 },
      { id: 3, kind: 'triangle', colorId: 'red', x: 69, y: 72, size: 18 },
      { id: 4, kind: 'circle', colorId: 'yellow', x: 50, y: 50, size: 13 },
      { id: 5, kind: 'star', colorId: 'orange', x: 50, y: 86, size: 16 },
    ],
  },
]

function makePuzzle(mode: ShapeMode, round: number): Puzzle {
  return mode === 'build' ? PICTURES[round % PICTURES.length] : matchPuzzle(round)
}

type Piece = { id: number; kind: ShapeKind; colorId: ColorId; rotate: number }

/** One puzzle after another; each round is a fresh board. */
export function ShapePuzzle({ mode }: { mode: 'match' | 'build' }) {
  const [round, setRound] = useState(0)
  return (
    <PuzzleBoard
      key={`${mode}-${round}`}
      mode={mode}
      round={round}
      onDone={() => setRound((value) => value + 1)}
    />
  )
}

function PuzzleBoard({
  mode,
  round,
  onDone,
}: {
  mode: 'match' | 'build'
  round: number
  onDone: () => void
}) {
  const { admit, cue, preferences } = usePlay()
  const language = preferences.nameLanguage
  const puzzle = useMemo(() => makePuzzle(mode, round), [mode, round])
  const pieces = useMemo<Piece[]>(
    () =>
      shuffle(
        puzzle.slots.map((slot) => ({
          id: slot.id,
          kind: slot.kind,
          colorId: slot.colorId,
          rotate: slot.rotate ?? 0,
        })),
        seeded(round * 31 + 7),
      ),
    [puzzle, round],
  )
  /** Slot ids that already hold a piece, and which piece id went where. */
  const [filled, setFilled] = useState<ReadonlySet<number>>(new Set())
  const [placed, setPlaced] = useState<ReadonlySet<number>>(new Set())
  const [selected, setSelected] = useState<number | null>(null)
  const [wiggle, setWiggle] = useState<string | null>(null)
  const [hint, setHint] = useState<number | null>(null)
  const [drag, setDrag] = useState<{ id: number; dx: number; dy: number } | null>(null)
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const gesture = useRef<{
    id: number
    pointerId: number
    x: number
    y: number
    /** Where the piece's centre was when it was picked up. */
    cx: number
    cy: number
    moved: boolean
  } | null>(null)
  const messageId = useRef(0)
  const timers = useRef<number[]>([])
  const done = filled.size === puzzle.slots.length

  const later = (callback: () => void, ms: number) => {
    timers.current.push(window.setTimeout(callback, ms))
  }
  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )

  const say = (text: string) => {
    const id = ++messageId.current
    setMessage({ id, text })
    later(() => setMessage((current) => (current?.id === id ? null : current)), 1500)
  }
  const nameOf = (kind: ShapeKind) => cueName(shapeCue(kind), language)
  const shake = (key: string) => {
    setWiggle(key)
    later(() => setWiggle((current) => (current === key ? null : current)), 450)
  }

  /** Put piece `pieceId` into `slot`, if the shape fits. */
  const place = (pieceId: number, slot: Slot) => {
    const piece = pieces.find((item) => item.id === pieceId)
    if (!piece || placed.has(pieceId)) return false
    if (filled.has(slot.id) || piece.kind !== slot.kind) {
      shake(`piece-${pieceId}`)
      return false
    }
    setPlaced(new Set(placed).add(pieceId))
    const next = new Set(filled).add(slot.id)
    setFilled(next)
    setSelected(null)
    setHint(null)
    say(`${nameOf(slot.kind)}!`)
    cue(shapeCue(slot.kind))
    if (next.size === puzzle.slots.length) {
      later(() => {
        say(cueName('praise', language))
        cue('praise')
      }, 900)
      later(onDone, 3600)
    }
    return true
  }
  const freeSlotFor = (kind: ShapeKind) =>
    puzzle.slots.find((slot) => slot.kind === kind && !filled.has(slot.id))

  const pick = (piece: Piece) => {
    if (!admit()) return
    if (selected === piece.id) {
      setSelected(null)
      return
    }
    setSelected(piece.id)
    say(`${nameOf(piece.kind)}!`)
    cue(shapeCue(piece.kind))
  }
  const tapSlot = (slot: Slot) => {
    if (!admit()) return
    if (selected === null) {
      // Nothing is picked up: say what goes here.
      say(`${nameOf(slot.kind)}!`)
      if (!filled.has(slot.id)) cue(shapeCue(slot.kind))
      return
    }
    place(selected, slot)
  }

  const beginDrag = (event: PointerEvent<HTMLButtonElement>, piece: Piece) => {
    if (event.button !== 0 || gesture.current || placed.has(piece.id)) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = event.currentTarget.getBoundingClientRect()
    gesture.current = {
      id: piece.id,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      cx: box.left + box.width / 2,
      cy: box.top + box.height / 2,
      moved: false,
    }
  }
  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (!current.moved && Math.hypot(dx, dy) > 6) current.moved = true
    if (current.moved) setDrag({ id: current.id, dx, dy })
  }
  const endDrag = (event: PointerEvent<HTMLButtonElement>, piece: Piece) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    gesture.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
    setDrag(null)
    if (!current.moved) {
      pick(piece)
      return
    }
    if (!admit()) return
    // Where did it land? Take the nearest free outline of the same shape within reach.
    const cx = current.cx + (event.clientX - current.x)
    const cy = current.cy + (event.clientY - current.y)
    let best: { slot: Slot; distance: number } | null = null
    for (const slot of puzzle.slots) {
      if (slot.kind !== piece.kind || filled.has(slot.id)) continue
      const element = stage.current?.querySelector<HTMLElement>(`[data-slot="${slot.id}"]`)
      if (!element) continue
      const box = element.getBoundingClientRect()
      const distance = Math.hypot(cx - (box.left + box.width / 2), cy - (box.top + box.height / 2))
      const reach = Math.max(box.width * 0.8, 52)
      if (distance <= reach && (!best || distance < best.distance)) best = { slot, distance }
    }
    if (best) place(piece.id, best.slot)
    else shake(`piece-${piece.id}`)
  }

  /** A tap on the empty scene, or a play key, gently shows where a piece could go. */
  const explore = () => {
    if (!admit()) return
    if (done) return
    const target =
      selected !== null
        ? freeSlotFor(pieces.find((item) => item.id === selected)?.kind ?? 'circle')
        : puzzle.slots.find((slot) => !filled.has(slot.id))
    if (target) {
      setHint(target.id)
      later(() => setHint((current) => (current === target.id ? null : current)), 1400)
    }
  }

  const remaining = pieces.filter((piece) => !placed.has(piece.id))
  const title = puzzle.title[language]
  return (
    <div className="shapes-layout puzzle-layout">
      <WorldSurface
        name={mode === 'build' ? 'Build a picture' : 'Match the shapes'}
        className="shapes-surface puzzle-surface"
        onExplore={explore}
        onSceneKey={(event) => {
          if (event.key === 'Escape' && selected !== null) {
            event.preventDefault()
            event.stopPropagation()
            setSelected(null)
            return true
          }
          return false
        }}
      >
        {!message && (
          <Text as="p" variant="child-word" className="puzzle-title" aria-hidden="true">
            {title}
          </Text>
        )}
        <div className="puzzle-canvas" ref={stage}>
          {puzzle.slots.map((slot) => {
            const isFilled = filled.has(slot.id)
            return (
              <Button
                variant="plain"
                key={slot.id}
                data-slot={slot.id}
                className={`puzzle-slot ${isFilled ? 'puzzle-slot-filled' : ''} ${hint === slot.id ? 'puzzle-slot-hint' : ''} ${wiggle === `slot-${slot.id}` ? 'puzzle-wiggle' : ''}`}
                style={
                  {
                    '--x': slot.x,
                    '--y': slot.y,
                    '--s': slot.size,
                    '--r': `${slot.rotate ?? 0}deg`,
                  } as CSSProperties
                }
                aria-label={`${isFilled ? 'Filled' : 'Empty'} ${slot.kind} place`}
                onClick={() => tapSlot(slot)}
              >
                <ShapeArtwork
                  kind={slot.kind}
                  color={COLOR_VALUES[slot.colorId]}
                  ghost={!isFilled}
                />
              </Button>
            )
          })}
        </div>
        <div className="puzzle-tray" role="group" aria-label="Pieces">
          {remaining.map((piece) => {
            const dragging = drag?.id === piece.id
            return (
              <Button
                variant="plain"
                key={piece.id}
                className={`puzzle-piece ${selected === piece.id ? 'shape-selected' : ''} ${dragging ? 'puzzle-piece-dragging' : ''} ${wiggle === `piece-${piece.id}` ? 'puzzle-wiggle' : ''}`}
                style={
                  dragging
                    ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.12)` }
                    : undefined
                }
                aria-label={`${piece.kind[0].toUpperCase()}${piece.kind.slice(1)} piece`}
                aria-pressed={selected === piece.id}
                onPointerDown={(event) => beginDrag(event, piece)}
                onPointerMove={moveDrag}
                onPointerUp={(event) => endDrag(event, piece)}
                onPointerCancel={() => {
                  gesture.current = null
                  setDrag(null)
                }}
                onClick={(event) => {
                  // Keyboard activation; pointer taps are handled on pointer up.
                  if (event.detail === 0) pick(piece)
                }}
              >
                <span
                  className="puzzle-piece-art"
                  style={{ transform: `rotate(${piece.rotate}deg)` }}
                >
                  <ShapeArtwork kind={piece.kind} color={COLOR_VALUES[piece.colorId]} />
                </span>
              </Button>
            )
          })}
        </div>
        {message && (
          <Text
            as="span"
            key={message.id}
            variant="feedback"
            className="shape-feedback"
            aria-hidden="true"
          >
            {message.text}
          </Text>
        )}
      </WorldSurface>
      <Text variant="support" className="sr-only" aria-live="polite">
        {message?.text ??
          (selected !== null
            ? 'Now choose the matching dashed place to put it in.'
            : `${puzzle.title.en} Choose a piece, then the dashed place it fits. Or drag it there.`)}
      </Text>
    </div>
  )
}
