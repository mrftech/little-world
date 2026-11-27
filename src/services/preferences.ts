import type { HabitatId } from '../domain/animal-catalogue'
import { DEFAULT_PACK, isPackId } from '../worlds/animal-packs'
import { DEFAULT_GARDEN_PLACE, isGardenPlace, type GardenPlaceId } from '../worlds/garden-packs'

export type Preferences = {
  schemaVersion: 1
  muted: boolean
  volume: number
  reducedMotion: boolean
  largeTargets: boolean
  reminderMinutes: 0 | 10 | 15 | 20
  /** Animals on screen: one at a time (default), or all six in a meadow. */
  animalView: 'one' | 'meadow'
  /** Which place the animals come from: the farm, the sea, the garden bugs and so on. */
  animalPack: HabitatId
  /** How the garden is shown: one thing, a small group together (default), or planting. */
  gardenView: 'one' | 'together' | 'plant'
  /** Which garden place: flowers, the veg patch, fruit, trees or garden things. */
  gardenPlace: GardenPlaceId
}
export const PREFERENCE_KEY = 'littleworld.preferences.v1'
export const DEFAULTS: Preferences = {
  schemaVersion: 1,
  muted: false,
  volume: 0.2,
  reducedMotion: false,
  largeTargets: false,
  reminderMinutes: 0,
  animalView: 'one',
  animalPack: DEFAULT_PACK,
  gardenView: 'together',
  gardenPlace: DEFAULT_GARDEN_PLACE,
}

export function validatePreferences(raw: unknown): Preferences {
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    !('schemaVersion' in raw) ||
    raw.schemaVersion !== 1
  )
    return { ...DEFAULTS }
  const value = raw as Record<string, unknown>
  return {
    schemaVersion: 1,
    muted: typeof value.muted === 'boolean' ? value.muted : DEFAULTS.muted,
    volume:
      typeof value.volume === 'number' &&
      Number.isFinite(value.volume) &&
      value.volume >= 0 &&
      value.volume <= 0.5
        ? value.volume
        : DEFAULTS.volume,
    reducedMotion:
      typeof value.reducedMotion === 'boolean' ? value.reducedMotion : DEFAULTS.reducedMotion,
    largeTargets:
      typeof value.largeTargets === 'boolean' ? value.largeTargets : DEFAULTS.largeTargets,
    reminderMinutes:
      [0, 10, 15, 20].includes(Number(value.reminderMinutes)) &&
      typeof value.reminderMinutes === 'number'
        ? (value.reminderMinutes as Preferences['reminderMinutes'])
        : DEFAULTS.reminderMinutes,
    animalView:
      value.animalView === 'one' || value.animalView === 'meadow'
        ? value.animalView
        : DEFAULTS.animalView,
    animalPack: isPackId(value.animalPack) ? value.animalPack : DEFAULTS.animalPack,
    gardenView:
      value.gardenView === 'one' || value.gardenView === 'together' || value.gardenView === 'plant'
        ? value.gardenView
        : DEFAULTS.gardenView,
    gardenPlace: isGardenPlace(value.gardenPlace) ? value.gardenPlace : DEFAULTS.gardenPlace,
  }
}
export function loadPreferences(): { value: Preferences; persistent: boolean } {
  try {
    const text = localStorage.getItem(PREFERENCE_KEY)
    if (text && text.length > 2048) return { value: { ...DEFAULTS }, persistent: true }
    return { value: validatePreferences(text ? JSON.parse(text) : null), persistent: true }
  } catch {
    return { value: { ...DEFAULTS }, persistent: false }
  }
}
export function savePreferences(value: Preferences): boolean {
  try {
    localStorage.setItem(PREFERENCE_KEY, JSON.stringify(validatePreferences(value)))
    return true
  } catch {
    return false
  }
}
export function resetPreferences(): boolean {
  try {
    localStorage.removeItem(PREFERENCE_KEY)
    return true
  } catch {
    return false
  }
}
