import { Button } from '../components/ui/button'
import { useEffect, useRef, useState } from 'react'
import { usePlay } from '../app/context'
import { Plant } from '../components/artwork'
import { SceneSky } from '../components/scene-backdrop'
import { WorldSurface } from '../components/world-surface'
import { appendBounded, clampPoint, gridPoint, LIMITS, type Point } from '../domain/rules'

type Flower = { id: number; point: Point; variant: number }
function keepPlantInScene(point: Point, width = 640, height = 400) {
  const target = Math.min(200, Math.max(110, Math.min(width, height) * 0.125))
  return clampPoint(point, width, height, target)
}
export function Garden() {
  const { admit, cue, paused } = usePlay()
  const [plants, setPlants] = useState<Flower[]>([])
  const [highlight, setHighlight] = useState<number | null>(null)
  const sequence = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const surface = useRef<HTMLDivElement>(null)
  const grow = (at?: Point) => {
    if (!admit()) return
    const index = sequence.current++
    const rect = surface.current?.getBoundingClientRect()
    const point = keepPlantInScene(at ?? gridPoint(index), rect?.width, rect?.height)
    setPlants((current) =>
      appendBounded(current, { id: index, point, variant: index % 3 }, LIMITS.plants),
    )
    cue('garden')
  }
  const activate = (id: number) => {
    if (!admit()) return
    setHighlight(id)
    cue('garden')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHighlight(null), 650)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const element = surface.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect()
      setPlants((current) =>
        current.map((plant) => ({
          ...plant,
          point: keepPlantInScene(plant.point, rect.width, rect.height),
        })),
      )
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (paused) clearTimeout(timer.current)
  }, [paused])
  return (
    <div ref={surface} className="world-content">
      <WorldSurface name="Magic Garden" className="garden-surface" onExplore={grow}>
        <div className="garden-backdrop" aria-hidden="true">
          <SceneSky />
          <div className="back-hill" />
          <div className="front-hill" />
          <div className="soil-speckles" />
        </div>
        {plants.map((plant) => (
          <Button
            variant="plain"
            key={plant.id}
            className={`garden-plant ${highlight === plant.id ? 'plant-wave' : ''}`}
            style={{ left: `${plant.point.x * 100}%`, top: `${plant.point.y * 100}%` }}
            aria-label={`${['Flower', 'Tulip', 'Little sprout'][plant.variant]} ${plant.id + 1}`}
            onPointerUp={(event) => {
              if (event.button === 0) activate(plant.id)
            }}
            onClick={(event) => {
              if (event.detail === 0) activate(plant.id)
            }}
          >
            <Plant variant={plant.variant} color={plant.variant === 0 ? '#dfa08a' : '#e6bf6a'} />
          </Button>
        ))}
      </WorldSurface>
    </div>
  )
}
