import { ANIMAL_NAMES, type AnimalId } from '../domain/rules'
import type { CueId } from '../services/audio'

export const CALLS: Record<AnimalId, string> = {
  cow: 'moo',
  sheep: 'baa',
  pig: 'oink',
  horse: 'neigh',
  duck: 'quack',
  dog: 'woof',
}
export const TOGETHER: Record<AnimalId, string> = {
  cow: 'Can you moo like a cow?',
  sheep: 'Can you baa like a sheep?',
  pig: 'Can you oink like a pig?',
  horse: 'Can you neigh like a horse?',
  duck: 'Can you quack like a duck?',
  dog: 'Can you woof like a dog?',
}
export const greeting = (id: AnimalId) => `${ANIMAL_NAMES[id]} says ${CALLS[id]}!`
export const wrap = (value: number, length: number) => (value + length) % length

/** How long the "says moo" caption stays up after a call. */
export const CALL_VISIBLE_MS = 1550

/** The sound cue for an animal's call alone, used by Find the animal. */
export const callCue = (id: AnimalId): CueId => `${id}-call`
