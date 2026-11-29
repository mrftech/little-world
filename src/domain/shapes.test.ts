import { describe, expect, it } from 'vitest'
import { BANGLA_NAMES } from './bangla'
import {
  ALL_SHAPES,
  COLOR_IDS,
  COLOR_VALUES,
  cueName,
  numeral,
  SHAPE_COLOR,
  SHAPE_CUE_IDS,
  shapeCue,
} from './shapes'

const CLIPS = new Set(
  Object.keys(import.meta.glob('../../public/audio/*.mp3')).map((path) => path.split('/').pop()),
)

describe('shape playground data', () => {
  it('has eight shapes and eight colours, each with a colour value', () => {
    expect(ALL_SHAPES).toHaveLength(8)
    expect(COLOR_IDS).toHaveLength(8)
    for (const kind of ALL_SHAPES) expect(COLOR_VALUES[SHAPE_COLOR[kind]]).toMatch(/^#/)
  })
  it('names every cue in both languages', () => {
    for (const id of SHAPE_CUE_IDS) {
      expect(cueName(id, 'en'), id).toBeTruthy()
      expect(BANGLA_NAMES[id], id).toBeTruthy()
      expect(cueName(id, 'bn')).toBe(BANGLA_NAMES[id])
    }
    expect(cueName(shapeCue('heart'), 'en')).toBe('Heart')
  })
  it('has an English and a Bangla clip for every cue', () => {
    for (const id of SHAPE_CUE_IDS) {
      expect(CLIPS.has(`${id}.mp3`), `${id}.mp3`).toBe(true)
      expect(CLIPS.has(`${id}-bn.mp3`), `${id}-bn.mp3`).toBe(true)
    }
  })
  it('writes numbers in Bangla digits when Bangla is chosen', () => {
    expect(numeral(7, 'en')).toBe('7')
    expect(numeral(7, 'bn')).toBe('৭')
    expect(numeral(10, 'bn')).toBe('১০')
  })
})
