import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { BrushCleaning, PawPrint } from 'lucide-react'
import { usePlay } from '../app/context'
import { AnimalArtwork, ShapeArtwork } from '../components/artwork'
import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { WorldSurface } from '../components/world-surface'
import { pointFromClient } from '../lib/utils'
import {
  ANIMALS,
  ANIMAL_NAMES,
  clampPoint,
  COLORS,
  LIMITS,
  SHAPES,
  type AnimalId,
  type Point,
  type ShapeKind,
} from '../domain/rules'

type Shape = { id: number; kind: ShapeKind; color: string; point: Point }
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

  return SHAPES.map((kind, index) => ({
    id: index,
    kind,
    color: COLORS[index],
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
  return points[(index - SHAPES.length) % points.length]
}

export function Shapes() {
  const { admit, cue, paused } = usePlay()
  const [shapes, setShapes] = useState<Shape[]>(() =>
    starterShapes(
      typeof window === 'undefined' ? 1280 : window.innerWidth,
      typeof window === 'undefined' ? 800 : window.innerHeight,
    ),
  )
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [friendTool, setFriendTool] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<ShapeFeedback | null>(null)
  const sequence = useRef(SHAPES.length)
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
  const showName = useCallback(
    (kind: ShapeKind) => showFeedback(`${kind[0].toUpperCase()}${kind.slice(1)}!`),
    [showFeedback],
  )
  const move = useCallback(
    (id: number, point: Point) =>
      setShapes((current) =>
        current.map((shape) => (shape.id === id ? { ...shape, point: clamp(point) } : shape)),
      ),
    [clamp],
  )
  const spawn = (kind?: ShapeKind, at?: Point) => {
    if (!admit()) return
    setFriendTool(false)
    const id = sequence.current++
    const shapeKind = kind ?? SHAPES[id % SHAPES.length]
    const shape = {
      id,
      kind: shapeKind,
      color: COLORS[SHAPES.indexOf(shapeKind)],
      point: clamp(at ?? nextShapePoint(id, window.innerWidth)),
    }
    setShapes((current) => {
      if (current.length < LIMITS.shapes) return [...current, shape]
      const replace = current.findIndex((item) => item.id !== selected)
      return replace < 0 ? current : [...current.filter((_, index) => index !== replace), shape]
    })
    showName(shapeKind)
    cue('shape')
  }
  const inviteFriend = (at?: Point) => {
    if (!admit()) return
    const id = sequence.current++
    const animal = ANIMALS[id % ANIMALS.length]!
    const visitor = { id, animal, point: clamp(at ?? nextShapePoint(id, window.innerWidth)) }
    setVisitors((current) => [...current.slice(-(LIMITS.effects - 1)), visitor])
    showFeedback(`${ANIMAL_NAMES[animal]} joins!`)
    cue(animal)
  }
  const greetFriend = (visitor: Visitor) => {
    if (!admit()) return
    showFeedback(`${ANIMAL_NAMES[visitor.animal]} says hello!`)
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
        if (shape) showName(shape.kind)
        finish()
        cue('shape')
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
    showName(shape.kind)
    cue('shape')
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
    if (shape) {
      showName(shape.kind)
      cue('shape')
    }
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
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), [])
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
  return (
    <div className="shapes-layout" ref={bounds}>
      <div className="shape-tools" role="group" aria-label="Shape palette">
        <div className="shape-palette">
          {SHAPES.map((kind, index) => (
            <Button
              variant="plain"
              key={kind}
              className="palette-button"
              aria-label={`Add ${kind}`}
              onClick={() => spawn(kind)}
            >
              <ShapeArtwork kind={kind} color={COLORS[index]} />
              <Text as="span" variant="support" className="shape-choice-name">
                {kind[0].toUpperCase() + kind.slice(1)}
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
              Friend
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
            showName(shape.kind)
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
              {shape.kind[0].toUpperCase() + shape.kind.slice(1)}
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
              {ANIMAL_NAMES[visitor.animal]}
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
