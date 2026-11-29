import { afterEach, describe, expect, it, vi } from 'vitest'
import { SHAPE_CUE_IDS } from '../domain/shapes'
import { PlayAudio } from './audio'

function setup({ rejectResume = false, deferDecode = false } = {}) {
  const sources: {
    start: ReturnType<typeof vi.fn>
    stop: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
    connect: ReturnType<typeof vi.fn>
    buffer: unknown
    onended: (() => void) | null
  }[] = []
  const resolves: ((buffer: AudioBuffer) => void)[] = []
  const decode = vi.fn(() =>
    deferDecode
      ? new Promise<AudioBuffer>((resolve) => resolves.push(resolve))
      : Promise.resolve({} as AudioBuffer),
  )
  const gain = { gain: { value: 0 }, connect: vi.fn() }
  class Context {
    state = 'running'
    destination = {}
    resume = () => (rejectResume ? Promise.reject(new Error('denied')) : Promise.resolve())
    close = vi.fn(() => Promise.resolve())
    createGain = () => gain
    decodeAudioData = decode
    createBufferSource = () => {
      const source = {
        start: vi.fn(),
        stop: vi.fn(),
        disconnect: vi.fn(),
        connect: vi.fn(),
        buffer: null,
        onended: null,
      }
      sources.push(source)
      return source
    }
  }
  vi.stubGlobal('AudioContext', Context)
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }),
    ),
  )
  vi.spyOn(performance, 'now').mockReturnValue(1000)
  return { audio: new PlayAudio(), sources, resolves, decode, gain }
}
/** Six full animal clips, six call-only clips, and the garden and shape effects. */
const CLIP_COUNT = 175 + SHAPE_CUE_IDS.length

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
describe('shared audio lifecycle', () => {
  it('plays a single immediate cue, drops overlaps, and stops on mute', async () => {
    const { audio, sources, decode, gain } = setup()
    expect(await audio.unlockFromGesture()).toBe(true)
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(CLIP_COUNT))
    await Promise.resolve()
    audio.setEnabled(true)
    expect(audio.requestCue('cow')).toBe('played')
    expect(audio.requestCue('dog')).toBe('suppressed')
    expect(sources).toHaveLength(1)
    audio.setPreferences(true, 0.5)
    expect(sources[0].stop).toHaveBeenCalledOnce()
    expect(gain.gain.value).toBe(0)
    expect(audio.requestCue('dog')).toBe('suppressed')
    audio.dispose()
  })
  it('never starts late sound when pending decoding finishes after pause', async () => {
    const { audio, resolves, decode, sources } = setup({ deferDecode: true })
    await audio.unlockFromGesture()
    audio.setEnabled(true)
    expect(audio.requestCue('cow')).toBe('unavailable')
    audio.setEnabled(false)
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(CLIP_COUNT))
    resolves.forEach((resolve) => resolve({} as AudioBuffer))
    await Promise.resolve()
    await Promise.resolve()
    expect(sources).toHaveLength(0)
    expect(audio.requestCue('cow')).toBe('suppressed')
    audio.dispose()
  })
  it('recovers autoplay denial without throwing', async () => {
    const { audio } = setup({ rejectResume: true })
    expect(await audio.unlockFromGesture()).toBe(false)
    audio.dispose()
  })
  it('previews an explicitly requested cue at the selected level without enabling play audio', async () => {
    const { audio, sources, gain } = setup()
    audio.setPreferences(false, 0.3)
    expect(await audio.previewFromGesture('garden')).toBe('played')
    expect(sources).toHaveLength(1)
    expect(gain.gain.value).toBe(0.3)
    audio.dispose()
    expect(sources[0].stop).toHaveBeenCalledOnce()
  })
  it('never starts a pending preview after focus loss or panel disposal', async () => {
    for (const dispose of [false, true]) {
      const { audio, resolves, decode, sources } = setup({ deferDecode: true })
      const preview = audio.previewFromGesture('garden')
      await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(CLIP_COUNT))
      if (dispose) audio.dispose()
      else audio.setEnabled(false)
      resolves.forEach((resolve) => resolve({} as AudioBuffer))
      expect(await preview).toBe('suppressed')
      expect(sources).toHaveLength(0)
      audio.dispose()
    }
  })
  it('a newer preview supersedes an older pending request', async () => {
    const { audio, resolves, decode, sources } = setup({ deferDecode: true })
    const first = audio.previewFromGesture('garden')
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(CLIP_COUNT))
    audio.setEnabled(false)
    const second = audio.previewFromGesture('garden')
    resolves.forEach((resolve) => resolve({} as AudioBuffer))
    expect(await first).toBe('suppressed')
    expect(await second).toBe('played')
    expect(sources).toHaveLength(1)
    audio.dispose()
  })
})

describe('the newest spoken name wins', () => {
  async function ready() {
    const made = setup()
    await made.audio.unlockFromGesture()
    await vi.waitFor(() => expect(made.decode).toHaveBeenCalledTimes(CLIP_COUNT))
    await Promise.resolve()
    made.audio.setEnabled(true)
    return made
  }
  const clock = (ms: number) => vi.spyOn(performance, 'now').mockReturnValue(ms)

  it('replaces the name still playing with the newer one once the gap has passed', async () => {
    const { audio, sources } = await ready()
    clock(1000)
    expect(audio.requestCue('cow')).toBe('played')
    clock(1400)
    expect(audio.requestCue('dog')).toBe('played')
    expect(sources).toHaveLength(2)
    expect(sources[0].stop).toHaveBeenCalledOnce()
    expect(sources[1].start).toHaveBeenCalledOnce()
    audio.dispose()
  })
  it('says only the latest name of a fast burst, a moment later', async () => {
    vi.useFakeTimers()
    const { audio, sources } = await ready()
    clock(1000)
    expect(audio.requestCue('cow')).toBe('played')
    clock(1050)
    expect(audio.requestCue('sheep')).toBe('suppressed')
    clock(1100)
    expect(audio.requestCue('pig')).toBe('suppressed')
    clock(1150)
    expect(audio.requestCue('horse')).toBe('suppressed')
    expect(sources).toHaveLength(1)
    clock(1400)
    vi.advanceTimersByTime(400)
    // The cow was cut off and only the newest name, the horse, followed.
    expect(sources).toHaveLength(2)
    expect(sources[0].stop).toHaveBeenCalledOnce()
    expect(sources[1].start).toHaveBeenCalledOnce()
    audio.dispose()
    vi.useRealTimers()
  })
  it('never restarts the name already playing, and never cuts off an effect', async () => {
    const { audio, sources } = await ready()
    clock(1000)
    expect(audio.requestCue('cow')).toBe('played')
    clock(1500)
    expect(audio.requestCue('cow')).toBe('suppressed')
    audio.stopAll()
    clock(2000)
    expect(audio.requestCue('garden')).toBe('played')
    clock(2500)
    expect(audio.requestCue('cow')).toBe('suppressed')
    expect(audio.requestCue('shape')).toBe('suppressed')
    expect(sources).toHaveLength(2)
    expect(sources[1].stop).not.toHaveBeenCalled()
    audio.dispose()
  })
  it('loads a clip that was not ready and plays it once, only if it is still the latest', async () => {
    const { audio, resolves, decode, sources } = setup({ deferDecode: true })
    await audio.unlockFromGesture()
    audio.setEnabled(true)
    expect(audio.requestCue('cow')).toBe('unavailable')
    expect(audio.requestCue('dog')).toBe('unavailable')
    await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(CLIP_COUNT))
    resolves.forEach((resolve) => resolve({} as AudioBuffer))
    await vi.waitFor(() => expect(sources).toHaveLength(1))
    await Promise.resolve()
    expect(sources[0].start).toHaveBeenCalledOnce()
    expect(decode).toHaveBeenCalledTimes(CLIP_COUNT)
    audio.dispose()
  })
  it('drops a waiting name when sound is paused or muted', async () => {
    vi.useFakeTimers()
    const { audio, sources } = await ready()
    clock(1000)
    audio.requestCue('cow')
    clock(1050)
    audio.requestCue('dog')
    audio.setEnabled(false)
    clock(1500)
    vi.advanceTimersByTime(500)
    expect(sources).toHaveLength(1)
    audio.dispose()
    vi.useRealTimers()
  })
})

describe('spoken name language', () => {
  it('loads the Bangla clip where one exists and the English clip otherwise', async () => {
    const { audio } = setup()
    audio.setLanguage('bn')
    await audio.unlockFromGesture()
    const urls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0]))
    expect(urls).toContain('/audio/rose-bn.mp3')
    expect(urls).toContain('/audio/poppy-bn.mp3')
    expect(urls).toContain('/audio/garden.mp3')
    expect(urls).not.toContain('/audio/rose.mp3')
    expect(urls).not.toContain('/audio/garden-bn.mp3')
  })
  it('keeps loaded clips when the language changes, loading only the Bangla ones', async () => {
    const { audio } = setup()
    await audio.unlockFromGesture()
    const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls
    const before = calls.length
    audio.setLanguage('bn')
    await vi.waitFor(() => expect(calls.length).toBeGreaterThan(before))
    const urls = calls.slice(before).map((c) => String(c[0]))
    expect(urls.every((url) => url.endsWith('-bn.mp3'))).toBe(true)
    const afterBangla = calls.length
    audio.setLanguage('en')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(calls.length).toBe(afterBangla)
  })
})
