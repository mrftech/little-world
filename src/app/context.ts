import { createContext, useContext } from 'react'
import type { CueId, CueResult, RhythmInstrument } from '../services/audio'
import type { Preferences } from '../services/preferences'

export type PauseReason = 'manual' | 'away' | 'reminder' | null
export type PlayContextValue = {
  started: boolean
  paused: PauseReason
  ending: boolean
  endingPrompt: string
  preferences: Preferences
  persistent: boolean
  reducedMotion: boolean
  deviceReducedMotion: boolean
  audioUnavailable: boolean
  enteringKids: boolean
  kidModeError: string
  start: () => Promise<boolean>
  pause: (reason?: Exclude<PauseReason, null>) => void
  resume: () => Promise<boolean>
  end: () => void
  setPreferences: (patch: Partial<Preferences>) => void
  reset: () => void
  admit: () => boolean
  cue: (id: CueId) => void
  playNote: (frequency: number, instrument: RhythmInstrument) => CueResult
  openParents: () => void
}
export const PlayContext = createContext<PlayContextValue | null>(null)
export function usePlay() {
  const context = useContext(PlayContext)
  if (!context) throw new Error('Play provider missing')
  return context
}
