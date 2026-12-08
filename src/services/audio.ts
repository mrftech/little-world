import { BANGLA_NAMES, type NameLanguage } from '../domain/bangla'
import { SHAPE_CUE_IDS, type ShapeCueId } from '../domain/shapes'
import { FRIEND_IDS, type FriendId } from '../domain/friends'
import { ANIMALS, LIMITS } from '../domain/rules'

export type AnimalCueId = (typeof ANIMALS)[number]
export type CueId = FriendId | 'garden' | 'shape' | ShapeCueId
export type CueResult = 'played' | 'suppressed' | 'unavailable'
/** The spoken names; the garden and shape effects are the only other cues. */
const isName = (id: CueId) => id !== 'garden' && id !== 'shape'
export type { NameLanguage }
/** The pictures that already have a Bangla spoken name, as public/audio/<id>-bn.mp3.
 * Any other picture says its English name even when Bangla is chosen. */
export const BANGLA_NAME_IDS: ReadonlySet<string> = new Set(Object.keys(BANGLA_NAMES))
const clipUrl = (id: CueId, language: NameLanguage) =>
  language === 'bn' && BANGLA_NAME_IDS.has(id) ? `/audio/${id}-bn.mp3` : `/audio/${id}.mp3`
export type RhythmInstrument = 'marimba' | 'kalimba' | 'chimes'
const CUES: CueId[] = [...FRIEND_IDS, ...SHAPE_CUE_IDS, 'garden', 'shape']
type NoteVoice = { oscillators: OscillatorNode[]; remaining: number; envelope: GainNode }
/** Makes one note about as loud as a spoken name. Five notes at once, the most allowed,
 * still stay below clipping. */
const NOTE_PEAK = 1.3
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
  /** Decoded clips by file, so each language keeps its own and switching loses nothing. */
  private buffers = new Map<string, AudioBuffer>()
  private noteVoices = new Set<NoteVoice>()
  private preparing: Promise<void> | null = null
  private muted = false
  private volume = 0.5
  private language: NameLanguage = 'en'
  private enabled = false
  private lastStart = -Infinity
  private disposed = false
  private generation = 0
  /** The cue now playing, if any. */
  private playing: CueId | null = null
  /** A newer name waiting for the short gap between clips to pass. */
  private pending: ReturnType<typeof setTimeout> | null = null
  /** The latest cue asked for while its clip was still loading. */
  private wanted: CueId | null = null
  private loading = new Map<string, Promise<void>>()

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
      CUES.filter((id) => !this.buffers.has(clipUrl(id, this.language))).map((id) => this.load(id)),
    )
  }
  /** One clip is fetched and decoded once, however many callers want it. */
  private load(id: CueId): Promise<void> {
    const url = clipUrl(id, this.language)
    const existing = this.loading.get(url)
    if (existing) return existing
    const context = this.context
    if (!context) return Promise.resolve()
    const task = (async () => {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Audio unavailable')
      const buffer = await context.decodeAudioData(await response.arrayBuffer())
      if (!this.disposed) this.buffers.set(url, buffer)
    })().finally(() => {
      this.loading.delete(url)
    })
    this.loading.set(url, task)
    return task
  }
  /** Choose the language of the spoken names. Only the clips that differ are loaded;
   * the Bangla ones first, since the others are already here. */
  setLanguage(language: NameLanguage) {
    if (language === this.language) return
    this.language = language
    if (this.context && !this.disposed)
      void this.prepare().catch(() => {
        // A clip that cannot load stays silent; play carries on.
      })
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
  /** The newest name wins. If another name is still playing it is stopped, so what
   * is heard is what is on screen; a name that arrives inside the short gap between
   * clips waits for the gap to pass, and only the latest of a burst is said. The same
   * name is never restarted while it plays, and the two small effects are never cut
   * off. A clip that has not finished loading is loaded now and played when ready. */
  requestCue(id: CueId): CueResult {
    if (!this.enabled || this.muted || this.volume === 0) return 'suppressed'
    const name = isName(id)
    const gapLeft = LIMITS.audioGapMs - (performance.now() - this.lastStart)
    if (this.source) {
      if (!name || this.playing === id || !this.playing || !isName(this.playing))
        return 'suppressed'
      if (gapLeft > 0) {
        this.later(id, gapLeft)
        return 'suppressed'
      }
      this.stopSource()
      return this.begin(id)
    }
    if (gapLeft > 0) {
      if (name) this.later(id, gapLeft)
      return 'suppressed'
    }
    return this.begin(id)
  }
  private begin(id: CueId): CueResult {
    const buffer = this.buffers.get(clipUrl(id, this.language))
    if (!this.context || this.context.state !== 'running' || !this.gain) return 'unavailable'
    if (!buffer) {
      this.wantLoaded(id)
      return 'unavailable'
    }
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.connect(this.gain)
    source.onended = () => {
      if (this.source === source) {
        this.source = null
        this.playing = null
      }
      source.disconnect()
    }
    this.source = source
    this.playing = id
    this.lastStart = performance.now()
    source.start()
    return 'played'
  }
  /** Say `id` once the gap since the last clip has passed, unless something newer came. */
  private later(id: CueId, delayMs: number) {
    if (this.pending) clearTimeout(this.pending)
    const attempt = this.generation
    this.pending = setTimeout(() => {
      this.pending = null
      if (attempt === this.generation && !this.disposed) this.requestCue(id)
    }, delayMs)
  }
  /** A tap arrived before its clip had loaded: load it now, then play it if still wanted. */
  private wantLoaded(id: CueId) {
    this.wanted = id
    const attempt = this.generation
    void this.load(id)
      .then(() => {
        if (this.wanted !== id || attempt !== this.generation || this.disposed) return
        this.wanted = null
        if (this.buffers.has(clipUrl(id, this.language))) this.requestCue(id)
      })
      .catch(() => {
        // A clip that cannot load stays silent; play carries on.
      })
  }
  private stopSource() {
    const source = this.source
    this.source = null
    this.playing = null
    if (source) {
      source.onended = null
      source.stop()
      source.disconnect()
    }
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
    envelope.gain.exponentialRampToValueAtTime(NOTE_PEAK, now + 0.018)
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
    if (this.pending) clearTimeout(this.pending)
    this.pending = null
    this.wanted = null
    this.stopSource()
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
