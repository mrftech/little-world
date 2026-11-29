import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { BrushCleaning, PawPrint } from 'lucide-react'
import { usePlay } from '../app/context'
import { AnimalArtwork, ShapeArtwork } from '../components/artwork'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import { pointFromClient } from '../lib/utils'
import { BANGLA_NAMES } from '../domain/bangla'
import {
  ANIMALS,
  ANIMAL_NAMES,
  clampPoint,
  LIMITS,
  type AnimalId,
  type Point,
  type ShapeKind,
} from '../domain/rules'
import {
  ALL_SHAPES,
  COLOR_IDS,
  COLOR_VALUES,
  colorCue,
  cueName,
  MAX_COUNT,
  numberCue,
  numeral,
  SHAPE_COLOR,
  shapeCue,
  STARTER_SHAPES,
  type ColorId,
} from '../domain/shapes'

/** Where the n-th shape goes when counting: two tidy rows of five, clear of the palette. */
function countPoint(index: number): Point {
  return { x: 0.34 + (index % 5) * 0.135, y: 0.42 + (Math.floor(index / 5) % 2) * 0.26 }
}

type Shape = { id: number; kind: ShapeKind; color: string; colorId: ColorId; point: Point }
type Visitor = { id: number; animal: AnimalId; point: Point }
type Gesture = {
  pointerId: number
  entityId: number
  start: Point
  x: number
  y: number
  moved: boolean
  element: HTMLButtonElement
}

function starterShapes(width: number, height: number): Shape[] {
  const points: Point[] =
    height <= 500
      ? [
          { x: 0.22, y: 0.4 },
          { x: 0.43, y: 0.58 },
          { x: 0.66, y: 0.4 },
          { x: 0.85, y: 0.58 },
        ]
      : width <= 360
        ? [
            { x: 0.27, y: 0.57 },
            { x: 0.73, y: 0.57 },
            { x: 0.27, y: 0.75 },
            { x: 0.73, y: 0.75 },
          ]
        : width <= 640
          ? [
              { x: 0.27, y: 0.42 },
              { x: 0.73, y: 0.42 },
              { x: 0.27, y: 0.68 },
              { x: 0.73, y: 0.68 },
            ]
          : [
              { x: 0.18, y: 0.54 },
              { x: 0.4, y: 0.36 },
              { x: 0.64, y: 0.59 },
              { x: 0.83, y: 0.38 },
            ]

  return STARTER_SHAPES.map((kind, index) => ({
    id: index,
    kind,
    color: COLOR_VALUES[SHAPE_COLOR[kind]],
    colorId: SHAPE_COLOR[kind],
    point: points[index],
  }))
}

type ShapeFeedback = { id: number; text: string }

function nextShapePoint(index: number, width: number): Point {
  const points: Point[] =
    width <= 640
      ? [
          { x: 0.25, y: 0.76 },
          { x: 0.5, y: 0.76 },
          { x: 0.75, y: 0.76 },
          { x: 0.25, y: 0.27 },
          { x: 0.75, y: 0.27 },
          { x: 0.5, y: 0.54 },
        ]
      : [
          { x: 0.25, y: 0.78 },
          { x: 0.48, y: 0.78 },
          { x: 0.73, y: 0.78 },
          { x: 0.29, y: 0.25 },
          { x: 0.53, y: 0.25 },
          { x: 0.77, y: 0.25 },
          { x: 0.49, y: 0.56 },
        ]
  const offset = index - STARTER_SHAPES.length
  return points[((offset % points.length) + points.length) % points.length]
}

/** Free play. With `counting`, the scene starts empty and each shape added is counted
 * aloud, one to ten, in the chosen language. */
export function ShapePlay({ counting = false }: { counting?: boolean }) {
  const { admit, cue, paused, preferences } = usePlay()
  const language = preferences.nameLanguage
  const placeColours = preferences.shapePlace === 'colours' && !counting
  const [shapes, setShapes] = useState<Shape[]>(() =>
    counting
      ? []
      : starterShapes(
          typeof window === 'undefined' ? 1280 : window.innerWidth,
          typeof window === 'undefined' ? 800 : window.innerHeight,
        ),
  )
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [friendTool, setFriendTool] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<ShapeFeedback | null>(null)
  const sequence = useRef(counting ? 0 : STARTER_SHAPES.length)
  const countTimer = useRef<number[]>([])
  const feedbackSequence = useRef(0)
  const feedbackTimer = useRef<number>(0)
  const bounds = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const frame = useRef(0)
  const pendingPoint = useRef<Point | null>(null)
  const moveOrigin = useRef<Point | null>(null)
  const clamp = useCallback((point: Point) => {
    const rect = bounds.current?.querySelector('.world-surface')?.getBoundingClientRect()
    const target = rect
      ? Math.min(192, Math.max(108, Math.min(rect.width, rect.height) * 0.1 + 32))
      : 116
    return clampPoint(point, rect?.width, rect?.height, target)
  }, [])
  const showFeedback = useCallback((text: string) => {
    const id = ++feedbackSequence.current
    window.clearTimeout(feedbackTimer.current)
    setFeedback({ id, text })
    feedbackTimer.current = window.setTimeout(() => {
      setFeedback((current) => (current?.id === id ? null : current))
    }, 1250)
  }, [])
  const numberOf = (shape: Shape) => shapes.findIndex((item) => item.id === shape.id) + 1
  /** What a shape is called right now: its number, its colour, or its shape. */
  const labelOf = (shape: Shape) =>
    counting
      ? numeral(numberOf(shape), language)
      : placeColours
        ? cueName(colorCue(shape.colorId), language)
        : cueName(shapeCue(shape.kind), language)
  const speak = (shape: Shape, count = numberOf(shape)) => {
    if (counting) {
      const n = Math.min(Math.max(count, 1), MAX_COUNT)
      showFeedback(`${numeral(n, language)} ${cueName(numberCue(n), language)}!`)
      cue(numberCue(n))
    } else if (placeColours) {
      showFeedback(`${cueName(colorCue(shape.colorId), language)}!`)
      cue(colorCue(shape.colorId))
    } else {
      showFeedback(`${cueName(shapeCue(shape.kind), language)}!`)
      cue(shapeCue(shape.kind))
    }
  }
  const animalName = (animal: AnimalId) =>
    (language === 'bn' ? BANGLA_NAMES[animal] : undefined) ?? ANIMAL_NAMES[animal]
  const move = useCallback(
    (id: number, point: Point) =>
      setShapes((current) =>
        current.map((shape) => (shape.id === id ? { ...shape, point: clamp(point) } : shape)),
      ),
    [clamp],
  )
  const spawn = (kind?: ShapeKind, at?: Point, colorId?: ColorId) => {
    if (!admit()) return
    setFriendTool(false)
    const id = sequence.current++
    const shapeKind = kind ?? ALL_SHAPES[id % ALL_SHAPES.length]
    const paint =
      colorId ?? (placeColours ? COLOR_IDS[id % COLOR_IDS.length] : SHAPE_COLOR[shapeKind])
    const count = shapes.length + 1
    const shape: Shape = {
      id,
      kind: shapeKind,
      color: COLOR_VALUES[paint],
      colorId: paint,
      point: clamp(
        at ?? (counting ? countPoint(count - 1) : nextShapePoint(id, window.innerWidth)),
      ),
    }
    setShapes((current) => {
      if (current.length < LIMITS.shapes) return [...current, shape]
      const replace = current.findIndex((item) => item.id !== selected)
      return replace < 0 ? current : [...current.filter((_, index) => index !== replace), shape]
    })
    speak(shape, count)
    if (counting && count >= MAX_COUNT) {
      countTimer.current.push(
        window.setTimeout(() => {
          showFeedback(cueName('praise', language))
          cue('praise')
          countTimer.current.push(window.setTimeout(() => setShapes([]), 2400))
        }, 1100),
      )
    }
  }
  const inviteFriend = (at?: Point) => {
    if (!admit()) return
    const id = sequence.current++
    const animal = ANIMALS[id % ANIMALS.length]!
    const visitor = { id, animal, point: clamp(at ?? nextShapePoint(id, window.innerWidth)) }
    setVisitors((current) => [...current.slice(-(LIMITS.effects - 1)), visitor])
    showFeedback(language === 'bn' ? `${animalName(animal)}!` : `${animalName(animal)} joins!`)
    cue(animal)
  }
  const greetFriend = (visitor: Visitor) => {
    if (!admit()) return
    showFeedback(
      language === 'bn'
        ? `${animalName(visitor.animal)}!`
        : `${animalName(visitor.animal)} says hello!`,
    )
    cue(visitor.animal)
  }
  const finish = () => {
    setSelected(null)
    moveOrigin.current = null
  }
  const explore = (at?: Point) => {
    if (friendTool) {
      inviteFriend(at)
    } else if (selected !== null && at) {
      if (admit()) {
        move(selected, at)
        const shape = shapes.find((item) => item.id === selected)
        if (shape) speak(shape)
        finish()
      }
    } else spawn(undefined, at)
  }
  const select = (shape: Shape) => {
    if (!admit()) return
    if (selected === shape.id) {
      finish()
      return
    }
    setSelected(shape.id)
    moveOrigin.current = shape.point
    speak(shape)
  }
  const cancelGesture = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current)
    frame.current = 0
    pendingPoint.current = null
    const current = gesture.current
    gesture.current = null
    if (current) {
      if (current.element.hasPointerCapture(current.pointerId))
        current.element.releasePointerCapture(current.pointerId)
      move(current.entityId, current.start)
    }
  }, [move])
  const beginDrag = (event: PointerEvent<HTMLButtonElement>, shape: Shape) => {
    if (event.button !== 0 || gesture.current || !admit()) return
    event.currentTarget.setPointerCapture(event.pointerId)
    gesture.current = {
      pointerId: event.pointerId,
      entityId: shape.id,
      start: shape.point,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      element: event.currentTarget,
    }
    moveOrigin.current = shape.point
    setSelected(shape.id)
  }
  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = gesture.current
    const surface = bounds.current?.querySelector<HTMLElement>('.world-surface')
    if (!current || current.pointerId !== event.pointerId || !surface) return
    if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 5) current.moved = true
    if (!current.moved) return
    pendingPoint.current = pointFromClient(surface, event.clientX, event.clientY)
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        frame.current = 0
        if (pendingPoint.current && gesture.current)
          move(gesture.current.entityId, pendingPoint.current)
      })
  }
  const endDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    const shape = shapes.find((item) => item.id === current.entityId)
    if (current.moved) {
      if (pendingPoint.current) move(current.entityId, pendingPoint.current)
      finish()
    }
    if (shape) speak(shape)
    if (frame.current) cancelAnimationFrame(frame.current)
    frame.current = 0
    pendingPoint.current = null
    gesture.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }
  useEffect(() => {
    if (paused) cancelGesture()
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current)
    }
  }, [paused, cancelGesture])
  useEffect(
    () => () => {
      window.clearTimeout(feedbackTimer.current)
      countTimer.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )
  useEffect(() => {
    const element = bounds.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      cancelGesture()
      setShapes((current) => current.map((shape) => ({ ...shape, point: clamp(shape.point) })))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [clamp, cancelGesture])
  const palette = placeColours
    ? COLOR_IDS.map((id) => ({
        key: id,
        kind: 'circle' as ShapeKind,
        color: COLOR_VALUES[id],
        label: cueName(colorCue(id), language),
        aria: `Add a ${id} shape`,
        add: () => spawn(undefined, undefined, id),
      }))
    : ALL_SHAPES.map((kind) => ({
        key: kind,
        kind,
        color: COLOR_VALUES[SHAPE_COLOR[kind]],
        label: cueName(shapeCue(kind), language),
        aria: `Add ${kind}`,
        add: () => spawn(kind),
      }))
  return (
    <div className="shapes-layout" ref={bounds}>
      <div className="shape-tools" role="group" aria-label="Shape palette">
        <div className="shape-palette">
          {palette.map((item) => (
            <Button
              variant="plain"
              key={item.key}
              className="palette-button"
              aria-label={item.aria}
              onClick={item.add}
            >
              <ShapeArtwork kind={item.kind} color={item.color} />
              <Text as="span" variant="support" className="shape-choice-name">
                {item.label}
              </Text>
            </Button>
          ))}
          <Button
            variant="plain"
            className={`palette-button friend-tool ${friendTool ? 'friend-tool-active' : ''}`}
            aria-label="Invite an animal friend"
            aria-pressed={friendTool}
            onClick={() => {
              if (!admit()) return
              cancelGesture()
              setFriendTool((current) => !current)
              finish()
            }}
          >
            <PawPrint size={32} aria-hidden="true" />
            <Text as="span" variant="support" className="shape-choice-name">
              {language === 'bn' ? 'বন্ধু' : 'Friend'}
            </Text>
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (admit()) {
              cancelGesture()
              setShapes([])
              setVisitors([])
              finish()
            }
          }}
          aria-label="Clear scene"
        >
          <BrushCleaning size={20} />
        </Button>
      </div>
      <WorldSurface
        name="Shape Playground"
        className="shapes-surface"
        onExplore={explore}
        onSceneKey={(event) => {
          if (selected === null) return false
          const shape = shapes.find((item) => item.id === selected)
          if (!shape) return false
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (moveOrigin.current) move(selected, moveOrigin.current)
            cancelGesture()
            finish()
            return true
          }
          const deltas: Record<string, Point> = {
            ArrowLeft: { x: -0.05, y: 0 },
            ArrowRight: { x: 0.05, y: 0 },
            ArrowUp: { x: 0, y: -0.05 },
            ArrowDown: { x: 0, y: 0.05 },
          }
          const delta = deltas[event.key]
          if (delta && !event.ctrlKey && !event.altKey && !event.metaKey) {
            event.preventDefault()
            move(selected, { x: shape.point.x + delta.x, y: shape.point.y + delta.y })
            showFeedback(`${labelOf(shape)}!`)
            return true
          }
          return false
        }}
      >
        {shapes.map((shape) => (
          <Button
            variant="plain"
            key={shape.id}
            className={`play-shape ${selected === shape.id ? 'shape-selected' : ''}`}
            style={{ left: `${shape.point.x * 100}%`, top: `${shape.point.y * 100}%` }}
            aria-label={`${shape.kind[0].toUpperCase()}${shape.kind.slice(1)} shape ${shape.id + 1}`}
            aria-pressed={selected === shape.id}
            data-shape-kind={shape.kind}
            onClick={(event) => {
              if (event.detail === 0) select(shape)
            }}
            onPointerDown={(event) => beginDrag(event, shape)}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={cancelGesture}
            onLostPointerCapture={() => {
              if (gesture.current?.entityId === shape.id) cancelGesture()
            }}
          >
            <ShapeArtwork kind={shape.kind} color={shape.color} />
            <Text as="span" variant="control" className="play-shape-name" aria-hidden="true">
              {labelOf(shape)}
            </Text>
          </Button>
        ))}
        {visitors.map((visitor) => (
          <Button
            variant="plain"
            key={visitor.id}
            className="shape-visitor"
            style={{ left: `${visitor.point.x * 100}%`, top: `${visitor.point.y * 100}%` }}
            aria-label={`${ANIMAL_NAMES[visitor.animal]} visits the shape scene`}
            onPointerUp={(event) => {
              if (event.button === 0) greetFriend(visitor)
            }}
            onClick={(event) => {
              if (event.detail === 0) greetFriend(visitor)
            }}
          >
            <AnimalArtwork animal={visitor.animal} />
            <Text as="span" variant="control" className="shape-visitor-name" aria-hidden="true">
              {animalName(visitor.animal)}
            </Text>
          </Button>
        ))}
        {shapes.length === 0 && visitors.length === 0 && (
          <Text as="p" variant="child-word" className="shape-empty-prompt" aria-hidden="true">
            Pick a shape or invite a friend!
          </Text>
        )}
        {feedback && (
          <Text
            as="span"
            key={feedback.id}
            variant="feedback"
            className="shape-feedback"
            aria-hidden="true"
          >
            {feedback.text}
          </Text>
        )}
      </WorldSurface>
      <Text variant="support" className="sr-only" aria-live="polite">
        {feedback?.text ??
          (friendTool
            ? 'Tap an open spot to invite an animal friend into your shape scene.'
            : selected !== null
              ? 'Tap a spot to place your shape. Drag it to move it. Arrow keys move it; Escape puts it back.'
              : 'Choose a labeled shape to add it. Drag a shape to move it. Keyboard: Enter to pick it up, arrows to move.')}
      </Text>
    </div>
  )
}
