import { FRIEND_IDS, type FriendId } from '../domain/friends'
import { ANIMALS, LIMITS } from '../domain/rules'

export type AnimalCueId = (typeof ANIMALS)[number]
/** `<animal>-call` is the animal's call alone, with no spoken name. */
export type CueId = FriendId | `${AnimalCueId}-call` | 'garden' | 'shape'
export type CueResult = 'played' | 'suppressed' | 'unavailable'
export type RhythmInstrument = 'marimba' | 'kalimba' | 'chimes'
const CUES: CueId[] = [
  ...FRIEND_IDS,
  ...ANIMALS.map((id) => `${id}-call` as const),
  'garden',
  'shape',
]
type NoteVoice = { oscillators: OscillatorNode[]; remaining: number; envelope: GainNode }
const NOTE_TIMBRES: Record<
  RhythmInstrument,
  { duration: number; partials: { multiple: number; level: number; wave: OscillatorType }[] }
> = {
  marimba: {
    duration: 0.48,
    partials: [
      { multiple: 1, level: 0.3, wave: 'triangle' },
      { multiple: 2, level: 0.075, wave: 'sine' },
    ],
  },
  kalimba: {
    duration: 0.78,
    partials: [
      { multiple: 1, level: 0.29, wave: 'sine' },
      { multiple: 2.01, level: 0.09, wave: 'triangle' },
    ],
  },
  chimes: {
    duration: 1.05,
    partials: [
      { multiple: 1, level: 0.24, wave: 'sine' },
      { multiple: 2, level: 0.07, wave: 'sine' },
      { multiple: 3, level: 0.045, wave: 'sine' },
    ],
  },
}

export class PlayAudio {
  private context: AudioContext | null = null
  private gain: GainNode | null = null
  private source: AudioBufferSourceNode | null = null
  private buffers = new Map<CueId, AudioBuffer>()
  private noteVoices = new Set<NoteVoice>()
  private preparing: Promise<void> | null = null
  private muted = false
  private volume = 0.2
  private enabled = false
  private lastStart = -Infinity
  private disposed = false
  private generation = 0

  async unlockFromGesture(): Promise<boolean> {
    try {
      if (this.disposed) return false
      if (!this.context) {
        this.context = new AudioContext()
        this.gain = this.context.createGain()
        this.gain.gain.value = this.muted ? 0 : this.volume
        this.gain.connect(this.context.destination)
      }
      const resumed = this.context.resume()
      if (!this.preparing)
        this.preparing = this.prepare().finally(() => {
          this.preparing = null
        })
      await resumed
      return this.context.state === 'running'
    } catch {
      return false
    }
  }
  private async prepare() {
    const context = this.context
    if (!context) return
    await Promise.allSettled(
      CUES.filter((id) => !this.buffers.has(id)).map(async (id) => {
        const response = await fetch(`/audio/${id}.mp3`)
        if (!response.ok) throw new Error('Audio unavailable')
        const buffer = await context.decodeAudioData(await response.arrayBuffer())
        if (!this.disposed) this.buffers.set(id, buffer)
      }),
    )
  }
  setEnabled(enabled: boolean) {
    this.generation++
    this.enabled = enabled
    if (!enabled) this.stopAll()
  }
  /** Explicit caregiver preview; use a separate instance from play audio. */
  async previewFromGesture(id: CueId): Promise<CueResult> {
    this.setEnabled(true)
    const attempt = this.generation
    const ready = await this.unlockFromGesture()
    if (this.disposed || !this.enabled || attempt !== this.generation) return 'suppressed'
    if (!ready) {
      this.setEnabled(false)
      return 'unavailable'
    }
    await this.preparing
    if (this.disposed || !this.enabled || attempt !== this.generation) return 'suppressed'
    return this.requestCue(id)
  }
  setPreferences(muted: boolean, volume: number) {
    this.muted = muted
    this.volume = Math.min(0.5, Math.max(0, volume))
    if (this.gain) this.gain.gain.value = muted ? 0 : this.volume
    if (muted || volume === 0) this.stopAll()
  }
  requestCue(id: CueId): CueResult {
    if (
      !this.enabled ||
      this.muted ||
      this.volume === 0 ||
      this.source ||
      performance.now() - this.lastStart < LIMITS.audioGapMs
    )
      return 'suppressed'
    const buffer = this.buffers.get(id)
    if (!this.context || this.context.state !== 'running' || !this.gain || !buffer)
      return 'unavailable'
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.connect(this.gain)
    source.onended = () => {
      if (this.source === source) this.source = null
      source.disconnect()
    }
    this.source = source
    this.lastStart = performance.now()
    source.start()
    return 'played'
  }
  requestNote(frequency: number, instrument: RhythmInstrument): CueResult {
    if (!Number.isFinite(frequency) || !this.enabled || this.muted || this.volume === 0)
      return 'suppressed'
    const context = this.context
    const output = this.gain
    if (!context || context.state !== 'running' || !output) return 'unavailable'
    if (this.noteVoices.size >= 5) return 'suppressed'

    const now = context.currentTime
    const timbre = NOTE_TIMBRES[instrument]
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime(0.32, now + 0.018)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + timbre.duration)
    envelope.connect(output)

    const voice: NoteVoice = {
      oscillators: [],
      remaining: timbre.partials.length,
      envelope,
    }
    this.noteVoices.add(voice)
    for (const partial of timbre.partials) {
      const oscillator = context.createOscillator()
      const partialGain = context.createGain()
      oscillator.type = partial.wave
      oscillator.frequency.setValueAtTime(frequency * partial.multiple, now)
      partialGain.gain.value = partial.level
      oscillator.connect(partialGain)
      partialGain.connect(envelope)
      oscillator.onended = () => {
        partialGain.disconnect()
        voice.remaining -= 1
        if (voice.remaining === 0) {
          envelope.disconnect()
          this.noteVoices.delete(voice)
        }
      }
      oscillator.start(now)
      oscillator.stop(now + timbre.duration + 0.02)
      voice.oscillators.push(oscillator)
    }
    return 'played'
  }
  stopAll() {
    const source = this.source
    this.source = null
    if (source) {
      source.onended = null
      source.stop()
      source.disconnect()
    }
    for (const voice of this.noteVoices) {
      for (const oscillator of voice.oscillators) {
        oscillator.onended = null
        try {
          oscillator.stop()
        } catch {
          // A note may finish while pause or mute is stopping the other voices.
        }
        oscillator.disconnect()
      }
      voice.envelope.disconnect()
    }
    this.noteVoices.clear()
  }
  dispose() {
    this.disposed = true
    this.enabled = false
    this.stopAll()
    void this.context?.close()
    this.buffers.clear()
  }
}
