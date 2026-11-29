import { Button } from '../components/ui/button'
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePlay } from '../app/context'
import { SceneSky } from '../components/scene-backdrop'
import { WorldSurface } from '../components/world-surface'
import { AnimalMeadow } from './animal-meadow'
import { localizePack, type Friend } from './animal-packs'
import { AnimalSingle } from './animal-single'
import { findGardenPack, type GardenPack } from './garden-packs'
import { appendBounded, clampPoint, gridPoint, LIMITS, type Point } from '../domain/rules'

type Flower = { id: number; point: Point; friend: Friend }
function keepPlantInScene(point: Point, width = 640, height = 400) {
  const target = Math.min(200, Math.max(110, Math.min(width, height) * 0.125))
  return clampPoint(point, width, height, target)
}
/** The Garden shows one picture, a small group together (the default), or plants. */
export function Garden() {
  const { preferences } = usePlay()
  const language = preferences.nameLanguage
  const found = findGardenPack(preferences.gardenPlace)
  const pack = useMemo(() => localizePack(found, language), [found, language])
  // Keyed by place, so each visit starts from its first picture.
  if (preferences.gardenView === 'one')
    return <AnimalSingle key={pack.id} friends={pack.friends} garden />
  if (preferences.gardenView === 'together')
    return <AnimalMeadow key={pack.id} pack={pack} garden />
  return <GardenPlanting key={pack.id} pack={pack} />
}

function GardenPlanting({ pack }: { pack: GardenPack }) {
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
      appendBounded(
        current,
        { id: index, point, friend: pack.friends[index % pack.friends.length] },
        LIMITS.plants,
      ),
    )
    cue(pack.friends[index % pack.friends.length].id)
  }
  const activate = (plant: Flower) => {
    if (!admit()) return
    setHighlight(plant.id)
    cue(plant.friend.id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHighlight(null), 650)
  }
  useEffect(() => {
    for (const item of pack.friends) new Image().src = `/animals/${item.id}.webp`
    return () => clearTimeout(timer.current)
  }, [pack])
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
            aria-label={`${plant.friend.name} ${plant.id + 1}`}
            onPointerUp={(event) => {
              if (event.button === 0) activate(plant)
            }}
            onClick={(event) => {
              if (event.detail === 0) activate(plant)
            }}
          >
            <img
              src={`/animals/${plant.friend.id}.webp`}
              alt=""
              width={560}
              height={500}
              draggable={false}
            />
          </Button>
        ))}
      </WorldSurface>
    </div>
  )
}
