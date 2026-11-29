export type ShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'oval'
  | 'diamond'
  | 'rectangle'
export type Point = { x: number; y: number }
export const LIMITS = {
  burst: 3,
  actionsPerSecond: 6,
  pointers: 5,
  plants: 24,
  shapes: 16,
  effects: 12,
  audioGapMs: 300,
} as const
export const SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star']
export const COLORS = ['#ea957d', '#79b7ac', '#edb955', '#a987d0'] as const
export const WORLDS = [
  {
    id: 'garden',
    title: 'Magic Garden',
    subtitle: 'A little tap. A little bloom.',
    hint: 'Tap the soil or press a key to grow something lovely.',
    color: 'green',
    label: 'GROW & WONDER',
    number: '01',
  },
  {
    id: 'animals',
    title: 'Animal Discovery',
    subtitle: 'Make a few new friends.',
    hint: 'Tap a friend to hear its sound. Tap an empty spot or press a key for a surprise friend.',
    color: 'peach',
    label: 'LISTEN & DISCOVER',
    number: '02',
  },
  {
    id: 'shapes',
    title: 'Shape Playground',
    subtitle: 'Little shapes, big ideas.',
    hint: 'Choose shapes to make a picture. Invite an animal friend to join, and drag shapes to move them.',
    color: 'lilac',
    label: 'MAKE & EXPLORE',
    number: '03',
  },
  {
    id: 'rhythm',
    title: 'Rhythm Room',
    subtitle: 'Tap a note and make a tune.',
    hint: 'Tap a colorful note bar, tap anywhere in the room, or press a key to play a gentle note.',
    color: 'honey',
    label: 'LISTEN & PLAY',
    number: '04',
  },
] as const
export type WorldId = (typeof WORLDS)[number]['id']
export const ANIMALS = ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog'] as const
export type AnimalId = (typeof ANIMALS)[number]
export const ANIMAL_NAMES: Record<AnimalId, string> = {
  cow: 'Cow',
  sheep: 'Sheep',
  pig: 'Pig',
  horse: 'Horse',
  duck: 'Duck',
  dog: 'Dog',
}
export function isWorldId(value: string | undefined): value is WorldId {
  return WORLDS.some((world) => world.id === value)
}
export function isWorldPath(pathname: string) {
  const match = /^\/play\/([^/]+)$/.exec(pathname)
  return !!match && isWorldId(match[1])
}

export class InputBudget {
  private tokens: number = LIMITS.burst
  private last: number
  constructor(now = 0) {
    this.last = now
  }
  admit(now: number): boolean {
    if (!Number.isFinite(now)) return false
    this.tokens = Math.min(
      LIMITS.burst,
      this.tokens + (Math.max(0, now - this.last) * LIMITS.actionsPerSecond) / 1000,
    )
    this.last = Math.max(this.last, now)
    if (this.tokens < 1) return false
    this.tokens -= 1
    return true
  }
}

export function clampPoint(point: Point, width = 640, height = 400, target = 72): Point {
  const marginX = Math.min(0.5, target / Math.max(1, width) / 2)
  const marginY = Math.min(0.5, target / Math.max(1, height) / 2)
  return {
    x: Math.min(1 - marginX, Math.max(marginX, Number.isFinite(point.x) ? point.x : 0.5)),
    y: Math.min(1 - marginY, Math.max(marginY, Number.isFinite(point.y) ? point.y : 0.5)),
  }
}
export function gridPoint(index: number): Point {
  return { x: 0.16 + (index % 5) * 0.17, y: 0.34 + (Math.floor(index / 5) % 3) * 0.22 }
}
export function appendBounded<T>(items: T[], item: T, cap: number): T[] {
  return [...items.slice(-(cap - 1)), item]
}
type PlayKeyEvent = Pick<
  KeyboardEvent,
  'key' | 'repeat' | 'isComposing' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'
>

/** A modifier by itself is a single key; a modified second key is not. */
export function isSinglePlayKey(event: PlayKeyEvent) {
  return (
    !event.isComposing &&
    !!event.key &&
    !['Escape', 'Unidentified', 'Dead', 'Process'].includes(event.key) &&
    (!event.ctrlKey || event.key === 'Control' || event.key === 'AltGraph') &&
    (!event.altKey || event.key === 'Alt' || event.key === 'AltGraph') &&
    (!event.metaKey || event.key === 'Meta') &&
    (!event.shiftKey || event.key === 'Shift')
  )
}

export function isPlayKey(event: PlayKeyEvent) {
  return !event.repeat && isSinglePlayKey(event)
}
