import type { ComponentType } from 'react'
import { Flower2, Music2, PawPrint, Shapes as ShapesIcon, type LucideIcon } from 'lucide-react'
import { WORLDS, type WorldId } from '../domain/rules'
import { Animals } from './animals'
import { AnimalTools } from './animal-tools'
import { Garden } from './garden'
import { GardenTools } from './garden-tools'
import { Rhythm } from './rhythm'
import { Shapes } from './shapes-world'
import { ShapeTools } from './shape-tools'

/** Everything the app shell needs to present one world. Adding a world means
 * one entry in `WORLDS` (domain facts) and one entry here; the dock, play
 * screen, and wind-down pick it up without further wiring. */
type WorldPresentation = {
  /** Short dock/toolbar label. */
  shortName: string
  Icon: LucideIcon
  Scene: ComponentType
  /** Optional extra controls for the play toolbar, beside Restart. */
  Tools?: ComponentType
  /** Caregiver prompt shown while the world goes to sleep. */
  windDownPrompt: string
}

const PRESENTATION: Record<WorldId, WorldPresentation> = {
  garden: {
    shortName: 'Garden',
    Icon: Flower2,
    Scene: Garden,
    Tools: GardenTools,
    windDownPrompt: 'Can you find a leaf, flower, or tiny sprout together?',
  },
  animals: {
    shortName: 'Animals',
    Icon: PawPrint,
    Scene: Animals,
    Tools: AnimalTools,
    windDownPrompt: 'What animal would you like to say hello to outside?',
  },
  shapes: {
    shortName: 'Shapes',
    Icon: ShapesIcon,
    Scene: Shapes,
    Tools: ShapeTools,
    windDownPrompt: 'Can you spot a circle, square, or triangle nearby?',
  },
  rhythm: {
    shortName: 'Rhythm',
    Icon: Music2,
    Scene: Rhythm,
    windDownPrompt: 'Can you tap a little rhythm on your knees together?',
  },
}

export const WORLD_REGISTRY = WORLDS.map((world) => ({ ...world, ...PRESENTATION[world.id] }))
export type WorldEntry = (typeof WORLD_REGISTRY)[number]

export const DEFAULT_WIND_DOWN_PROMPT = 'A whole world is waiting outside, too.'

export function findWorld(id: string | undefined): WorldEntry | undefined {
  return WORLD_REGISTRY.find((world) => world.id === id)
}
