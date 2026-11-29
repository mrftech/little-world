import { useEffect, useMemo, useRef, useState } from 'react'
import { usePlay } from '../app/context'
import { ShapeArtwork } from '../components/artwork'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import type { ShapeKind } from '../domain/rules'
import {
  ALL_SHAPES,
  COLOR_IDS,
  COLOR_VALUES,
  colorCue,
  cueName,
  shapeCue,
  type ColorId,
} from '../domain/shapes'

/* Finish the pattern. A short row of shapes repeats (red, blue, red, blue...) with the
   last one hidden; the child chooses what comes next. A wrong choice just floats back,
   and a right one says its name and fills the gap. Patterns grow gently: two colours,
   two shapes, two-and-one, then three colours. There is no timer and no score. */

type Item = { kind: ShapeKind; colorId: ColorId }
type Round = { sequence: Item[]; answer: Item; choices: Item[]; by: 'color' | 'shape' }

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

function makeRound(round: number): Round {
  const random = seeded(round * 104729 + 5)
  const colors = shuffle(COLOR_IDS, random)
  const kinds = shuffle(ALL_SHAPES, random)
  const level = round % 4
  // A pattern is a unit that repeats; `unit` indexes into the items below.
  const byColor = (n: number): Item[] =>
    colors.slice(0, n).map((colorId) => ({ kind: 'circle' as ShapeKind, colorId }))
  const byShape = (n: number): Item[] =>
    kinds.slice(0, n).map((kind) => ({ kind, colorId: colors[0] }))
  const plan: { items: Item[]; unit: number[]; length: number; by: 'color' | 'shape' } =
    level === 0
      ? { items: byColor(2), unit: [0, 1], length: 5, by: 'color' }
      : level === 1
        ? { items: byShape(2), unit: [0, 1], length: 5, by: 'shape' }
        : level === 2
          ? { items: byColor(2), unit: [0, 0, 1], length: 5, by: 'color' }
          : { items: byColor(3), unit: [0, 1, 2], length: 5, by: 'color' }
  const full = Array.from({ length: plan.length + 1 }, (_, index) => {
    return plan.items[plan.unit[index % plan.unit.length]]
  })
  const answer = full[plan.length]
  const choices = shuffle(plan.items, random)
  return { sequence: full.slice(0, plan.length), answer, choices, by: plan.by }
}

const same = (a: Item, b: Item) => a.kind === b.kind && a.colorId === b.colorId

export function ShapePattern() {
  const [round, setRound] = useState(0)
  return <PatternBoard key={round} round={round} onDone={() => setRound((value) => value + 1)} />
}

function PatternBoard({ round, onDone }: { round: number; onDone: () => void }) {
  const { admit, cue, preferences } = usePlay()
  const language = preferences.nameLanguage
  const pattern = useMemo(() => makeRound(round), [round])
  const [solved, setSolved] = useState(false)
  const [wiggle, setWiggle] = useState<number | null>(null)
  const [hint, setHint] = useState(false)
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null)
  const messageId = useRef(0)
  const timers = useRef<number[]>([])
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
  const nameOf = (item: Item) =>
    pattern.by === 'color'
      ? cueName(colorCue(item.colorId), language)
      : cueName(shapeCue(item.kind), language)
  const speak = (item: Item) =>
    cue(pattern.by === 'color' ? colorCue(item.colorId) : shapeCue(item.kind))

  const choose = (item: Item, index: number) => {
    if (!admit() || solved) return
    if (same(item, pattern.answer)) {
      setSolved(true)
      say(`${nameOf(item)}!`)
      speak(item)
      later(() => {
        say(cueName('praise', language))
        cue('praise')
      }, 900)
      later(onDone, 3400)
    } else {
      setWiggle(index)
      later(() => setWiggle((current) => (current === index ? null : current)), 450)
    }
  }
  const explore = () => {
    if (!admit() || solved) return
    setHint(true)
    later(() => setHint(false), 1400)
  }
  const title = language === 'bn' ? 'এরপর কী আসবে?' : 'What comes next?'
  return (
    <div className="shapes-layout puzzle-layout">
      <WorldSurface
        name="Finish the pattern"
        className="shapes-surface puzzle-surface"
        onExplore={explore}
      >
        {!message && (
          <Text as="p" variant="child-word" className="puzzle-title" aria-hidden="true">
            {title}
          </Text>
        )}
        <div
          className="pattern-row"
          role="img"
          aria-label="A pattern of shapes with the last one hidden"
        >
          {pattern.sequence.map((item, index) => (
            <span key={index} className="pattern-item">
              <ShapeArtwork kind={item.kind} color={COLOR_VALUES[item.colorId]} />
            </span>
          ))}
          <span className={`pattern-item pattern-gap ${solved ? 'pattern-gap-solved' : ''}`}>
            <ShapeArtwork
              kind={pattern.answer.kind}
              color={COLOR_VALUES[pattern.answer.colorId]}
              ghost={!solved}
            />
            {!solved && (
              <Text as="span" variant="child-word" className="pattern-question" aria-hidden="true">
                ?
              </Text>
            )}
          </span>
        </div>
        <div className="puzzle-tray pattern-tray" role="group" aria-label="Choices">
          {pattern.choices.map((item, index) => (
            <Button
              variant="plain"
              key={`${item.kind}-${item.colorId}`}
              className={`puzzle-piece ${wiggle === index ? 'puzzle-wiggle' : ''} ${hint && same(item, pattern.answer) ? 'puzzle-slot-hint' : ''}`}
              aria-label={`${item.colorId} ${item.kind}`}
              onClick={() => choose(item, index)}
            >
              <span className="puzzle-piece-art">
                <ShapeArtwork kind={item.kind} color={COLOR_VALUES[item.colorId]} />
              </span>
            </Button>
          ))}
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
        {message?.text ?? 'What comes next in the pattern? Choose one of the shapes below.'}
      </Text>
    </div>
  )
}
