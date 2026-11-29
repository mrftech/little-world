import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULTS,
  loadPreferences,
  PREFERENCE_KEY,
  resetPreferences,
  savePreferences,
  validatePreferences,
} from './preferences'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})
describe('local preferences boundary', () => {
  it('keeps valid fields and defaults malformed fields independently', () => {
    expect(
      validatePreferences({
        schemaVersion: 1,
        muted: true,
        volume: Infinity,
        reducedMotion: 'true',
        reminderMinutes: '10',
        secret: 'discard',
      }),
    ).toEqual({ ...DEFAULTS, muted: true })
    expect(
      validatePreferences({
        schemaVersion: 1,
        muted: false,
        volume: 0.5,
        reducedMotion: true,
        reminderMinutes: 15,
      }),
    ).toEqual({ ...DEFAULTS, volume: 0.5, reducedMotion: true, reminderMinutes: 15 })
  })
  it('keeps the animal view only when it is a known choice', () => {
    expect(validatePreferences({ schemaVersion: 1, animalView: 'meadow' }).animalView).toBe(
      'meadow',
    )
    expect(validatePreferences({ schemaVersion: 1, animalView: 'one' }).animalView).toBe('one')
    for (const animalView of ['grid', 3, null, undefined, {}])
      expect(validatePreferences({ schemaVersion: 1, animalView }).animalView).toBe(
        DEFAULTS.animalView,
      )
    // Records saved before this setting existed still load with the default.
    expect(validatePreferences({ schemaVersion: 1, animalPack: 'sea' }).animalPack).toBe('sea')
    for (const animalPack of ['moon', 3, null, undefined, {}])
      expect(validatePreferences({ schemaVersion: 1, animalPack }).animalPack).toBe(
        DEFAULTS.animalPack,
      )
    expect(validatePreferences({ schemaVersion: 1, muted: true }).animalView).toBe('one')
  })
  it('tolerates broken JSON, oversized records, and unknown schemas without overwriting them', () => {
    for (const raw of [
      '{broken',
      'x'.repeat(3000),
      JSON.stringify({ schemaVersion: 2, volume: 0.4 }),
    ]) {
      localStorage.setItem(PREFERENCE_KEY, raw)
      expect(loadPreferences().value).toEqual(DEFAULTS)
      expect(localStorage.getItem(PREFERENCE_KEY)).toBe(raw)
    }
  })
  it('saves only the supported schema and removes just preferences on reset', () => {
    localStorage.setItem('other-app', 'keep')
    expect(savePreferences({ ...DEFAULTS, muted: true })).toBe(true)
    expect(loadPreferences().value.muted).toBe(true)
    expect(resetPreferences()).toBe(true)
    expect(localStorage.getItem(PREFERENCE_KEY)).toBeNull()
    expect(localStorage.getItem('other-app')).toBe('keep')
  })
  it('stays usable when browser storage is denied', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('denied')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    })
    expect(loadPreferences()).toEqual({ value: DEFAULTS, persistent: false })
    expect(savePreferences(DEFAULTS)).toBe(false)
    expect(resetPreferences()).toBe(false)
  })
})

describe('name language preference', () => {
  it('defaults to English and keeps only a valid Bangla choice', () => {
    expect(DEFAULTS.nameLanguage).toBe('en')
    expect(validatePreferences({ schemaVersion: 1, nameLanguage: 'bn' }).nameLanguage).toBe('bn')
    expect(validatePreferences({ schemaVersion: 1, nameLanguage: 'fr' }).nameLanguage).toBe('en')
  })
})

describe('shape playground preferences', () => {
  it('defaults to free play with shapes and keeps only valid choices', () => {
    expect(DEFAULTS.shapeMode).toBe('play')
    expect(DEFAULTS.shapePlace).toBe('shapes')
    const value = validatePreferences({
      schemaVersion: 1,
      shapeMode: 'match',
      shapePlace: 'colours',
    })
    expect(value.shapeMode).toBe('match')
    expect(value.shapePlace).toBe('colours')
    const bad = validatePreferences({ schemaVersion: 1, shapeMode: 'nope', shapePlace: 7 })
    expect(bad.shapeMode).toBe('play')
    expect(bad.shapePlace).toBe('shapes')
  })
})
