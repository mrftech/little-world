import { Button } from '../components/ui/button'
import { Text } from '../components/ui/typography'
import { useEffect, useRef, useState } from 'react'
import { usePlay } from '../app/context'
import { AnimalArtwork } from '../components/artwork'
import { FarmBackdrop } from '../components/scene-backdrop'
import { WorldSurface } from '../components/world-surface'
import { ANIMALS, ANIMAL_NAMES, LIMITS, type AnimalId, type Point } from '../domain/rules'

type AnimalGhost = { id: number; animal: AnimalId; point: Point }

function clampBetween(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function landingPoint(point?: Point): Point {
  return {
    x: clampBetween(point?.x ?? 0.12 + Math.random() * 0.76, 0.12, 0.88),
    y: clampBetween(point?.y ?? 0.18 + Math.random() * 0.62, 0.18, 0.8),
  }
}

function surpriseAnimal(): AnimalId {
  return ANIMALS[Math.floor(Math.random() * ANIMALS.length)]
}

export function Animals() {
  const { admit, cue } = usePlay()
  const [active, setActive] = useState<{ animal: AnimalId; id: number } | null>(null)
  const [ghosts, setGhosts] = useState<AnimalGhost[]>([])
  const feedbackSequence = useRef(0)
  const ghostSequence = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const ghostTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const calls: Record<AnimalId, string> = {
    cow: 'moo',
    sheep: 'baa',
    pig: 'oink',
    horse: 'neigh',
    duck: 'quack',
    dog: 'woof',
  }
  const greeting = (id: AnimalId) => `${ANIMAL_NAMES[id]} says ${calls[id]}!`
  const activate = (id: AnimalId, point?: Point) => {
    if (!admit()) return
    if (point) {
      const ghostId = ++ghostSequence.current
      setGhosts((current) => [
        ...current.slice(-(LIMITS.effects - 1)),
        { id: ghostId, animal: id, point: landingPoint(point) },
      ])
      ghostTimers.current.set(
        ghostId,
        setTimeout(() => {
          setGhosts((current) => current.filter((ghost) => ghost.id !== ghostId))
          ghostTimers.current.delete(ghostId)
        }, 900),
      )
    }
    const feedbackId = ++feedbackSequence.current
    setActive({ animal: id, id: feedbackId })
    cue(id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setActive((current) => (current?.id === feedbackId ? null : current))
    }, 1550)
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      for (const timeout of ghostTimers.current.values()) clearTimeout(timeout)
    },
    [],
  )
  return (
    <>
      <WorldSurface
        name="Animal Discovery"
        className="animals-surface"
        onExplore={(point) => {
          activate(surpriseAnimal(), landingPoint(point))
        }}
      >
        <FarmBackdrop />
        {ghosts.map((ghost) => (
          <span
            className="animal-ghost"
            key={ghost.id}
            style={{ left: `${ghost.point.x * 100}%`, top: `${ghost.point.y * 100}%` }}
            aria-hidden="true"
          >
            <AnimalArtwork animal={ghost.animal} />
          </span>
        ))}
        <div className="animal-grid">
          {ANIMALS.map((animal, index) => (
            <Button
              variant="plain"
              key={animal}
              className={`animal-friend animal-${index} ${active?.animal === animal ? 'animal-active' : ''}`}
              aria-label={greeting(animal)}
              onPointerUp={(event) => {
                if (event.button === 0) activate(animal)
              }}
              onClick={(event) => {
                if (event.detail === 0) activate(animal)
              }}
            >
              <span className="animal-illustration">
                <AnimalArtwork animal={animal} />
              </span>
              <Text as="span" variant="child-word" className="animal-name">
                {ANIMAL_NAMES[animal]}
              </Text>
            </Button>
          ))}
        </div>
        {active && (
          <Text
            as="span"
            key={active.id}
            variant="feedback"
            className="animal-feedback"
            aria-hidden="true"
          >
            {greeting(active.animal)}
          </Text>
        )}
      </WorldSurface>
      <Text
        variant="support"
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {active
          ? greeting(active.animal)
          : 'Tap an animal friend to hear its sound. Tap an empty spot or press a key for a surprise friend.'}
      </Text>
    </>
  )
}
