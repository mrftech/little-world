import { BANGLA_NAMES, type NameLanguage } from './bangla'
import type { ShapeKind } from './rules'

/* Everything the Shape Playground needs to know about its shapes, colours and
   numbers: what they are called, how they look, and the spoken-name clips they
   share with the other worlds (public/audio/<cue id>.mp3 and <cue id>-bn.mp3).
   The Bangla names live in bangla.ts, keyed by the same cue ids. */

export const ALL_SHAPES: readonly ShapeKind[] = [
  'circle',
  'square',
  'triangle',
  'star',
  'heart',
  'oval',
  'diamond',
  'rectangle',
]
/** The four shapes the playground starts with, in the order they appear. */
export const STARTER_SHAPES: readonly ShapeKind[] = ['circle', 'square', 'triangle', 'star']

export type ColorId = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange' | 'pink' | 'brown'
export const COLOR_IDS: readonly ColorId[] = [
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'orange',
  'pink',
  'brown',
]
/** Soft, calm versions of the colours, in the playground's own palette. */
export const COLOR_VALUES: Record<ColorId, string> = {
  red: '#e0766a',
  blue: '#6a9fd0',
  yellow: '#edb955',
  green: '#7fae7a',
  purple: '#a987d0',
  orange: '#eb9a5a',
  pink: '#e9a1bd',
  brown: '#a98467',
}
/** The colour each shape has when it is picked from the shape palette. */
export const SHAPE_COLOR: Record<ShapeKind, ColorId> = {
  circle: 'orange',
  square: 'green',
  triangle: 'yellow',
  star: 'purple',
  heart: 'red',
  oval: 'blue',
  diamond: 'pink',
  rectangle: 'brown',
}

/** What the playground is doing: free play, matching outlines, building a picture,
 * counting, or finishing a pattern. */
export type ShapeMode = 'play' | 'match' | 'build' | 'count' | 'pattern'
export const SHAPE_MODES: readonly ShapeMode[] = ['play', 'match', 'build', 'count', 'pattern']
export const isShapeMode = (value: unknown): value is ShapeMode =>
  typeof value === 'string' && (SHAPE_MODES as readonly string[]).includes(value)
/** What the palette offers in free play: the shapes, or the colours. */
export type ShapePlace = 'shapes' | 'colours'
export const isShapePlace = (value: unknown): value is ShapePlace =>
  value === 'shapes' || value === 'colours'

export type ShapeCueId = `shape-${ShapeKind}` | `color-${ColorId}` | `num-${number}` | 'praise'
export const shapeCue = (kind: ShapeKind): ShapeCueId => `shape-${kind}`
export const colorCue = (color: ColorId): ShapeCueId => `color-${color}`
export const numberCue = (n: number): ShapeCueId => `num-${n}`
export const MAX_COUNT = 10

/** One line per cue, so the English clip script can read this file:
 *  { id: 'shape-circle', en: 'Circle' } */
export const SHAPE_CUES: readonly { id: ShapeCueId; en: string }[] = [
  { id: 'shape-circle', en: 'Circle' },
  { id: 'shape-square', en: 'Square' },
  { id: 'shape-triangle', en: 'Triangle' },
  { id: 'shape-star', en: 'Star' },
  { id: 'shape-heart', en: 'Heart' },
  { id: 'shape-oval', en: 'Oval' },
  { id: 'shape-diamond', en: 'Diamond' },
  { id: 'shape-rectangle', en: 'Rectangle' },
  { id: 'color-red', en: 'Red' },
  { id: 'color-blue', en: 'Blue' },
  { id: 'color-yellow', en: 'Yellow' },
  { id: 'color-green', en: 'Green' },
  { id: 'color-purple', en: 'Purple' },
  { id: 'color-orange', en: 'Orange' },
  { id: 'color-pink', en: 'Pink' },
  { id: 'color-brown', en: 'Brown' },
  { id: 'num-1', en: 'One' },
  { id: 'num-2', en: 'Two' },
  { id: 'num-3', en: 'Three' },
  { id: 'num-4', en: 'Four' },
  { id: 'num-5', en: 'Five' },
  { id: 'num-6', en: 'Six' },
  { id: 'num-7', en: 'Seven' },
  { id: 'num-8', en: 'Eight' },
  { id: 'num-9', en: 'Nine' },
  { id: 'num-10', en: 'Ten' },
  { id: 'praise', en: 'Well done!' },
]
export const SHAPE_CUE_IDS: readonly ShapeCueId[] = SHAPE_CUES.map((cue) => cue.id)
const EN: Record<string, string> = Object.fromEntries(SHAPE_CUES.map((cue) => [cue.id, cue.en]))
/** The name to show for a cue, in the chosen language (English if there is no Bangla yet). */
export function cueName(id: ShapeCueId, language: NameLanguage): string {
  return (language === 'bn' ? BANGLA_NAMES[id] : undefined) ?? EN[id]
}
/** Numerals to show: Bangla digits when Bangla is chosen. */
export function numeral(n: number, language: NameLanguage): string {
  return language === 'bn'
    ? String(n).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)])
    : String(n)
}
