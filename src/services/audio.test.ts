import { afterEach, describe, expect, it, vi } from 'vitest'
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
const CLIP_COUNT = 131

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
