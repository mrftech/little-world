import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let disconnect: (() => void) | undefined
beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
})
afterEach(() => {
  disconnect?.()
  disconnect = undefined
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
async function host() {
  const callbacks = new Set<(event: MessageEvent) => void>()
  const postMessage = vi.fn()
  vi.stubGlobal('__LITTLEWORLD_DESKTOP__', 1)
  vi.stubGlobal('chrome', {
    webview: {
      postMessage,
      addEventListener: (_: string, callback: (event: MessageEvent) => void) =>
        callbacks.add(callback),
      removeEventListener: (_: string, callback: (event: MessageEvent) => void) =>
        callbacks.delete(callback),
    },
  })
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  const api = await import('./desktop')
  disconnect = api.connectDesktop()
  const receive = (data: unknown) =>
    callbacks.forEach((callback) => callback(new MessageEvent('message', { data })))
  const state = (extra = {}) =>
    receive({ version: 1, type: 'state', enabled: false, status: 'off', numLockOn: true, ...extra })
  state()
  return { api, receive, state, postMessage, callbacks }
}

describe('Windows desktop bridge', () => {
  it('leaves ordinary browser sessions unavailable', async () => {
    const api = await import('./desktop')
    expect(api.isDesktopHost()).toBe(false)
    api.connectDesktop()()
    expect(api.getDesktopSnapshot().available).toBe(false)
    await expect(api.setKidMode(true)).rejects.toThrow('unavailable')
  })
  it('requires a host acknowledgement before reporting Kid Mode enabled', async () => {
    const { api, state, postMessage } = await host()
    const change = api.setKidMode(true)
    expect(api.getDesktopSnapshot().changing).toBe(true)
    expect(api.getDesktopSnapshot().enabled).toBe(false)
    expect(postMessage).toHaveBeenLastCalledWith({
      version: 1,
      type: 'setKidMode',
      id: 1,
      enabled: true,
    })
    state({ id: 1, enabled: true, status: 'ready' })
    await change
    expect(api.getDesktopSnapshot().changing).toBe(false)
    expect(api.getDesktopSnapshot()).toMatchObject({
      enabled: true,
      status: 'ready',
      numLockOn: true,
    })
    expect(api.nativeOwnsKey()).toBe(false)
  })
  it('only forwards fresh, typed guarded-key pulses during active play', async () => {
    const { api, receive, state } = await host()
    const play = vi.fn()
    window.addEventListener('littleworld:desktop-play', play)
    try {
      api.setDesktopPlaying(true)
      state({ enabled: true, status: 'active' })
      expect(api.nativeOwnsKey('Meta')).toBe(true)
      expect(api.nativeOwnsKey('F24')).toBe(true)
      expect(api.nativeOwnsKey('CapsLock')).toBe(true)
      expect(api.nativeOwnsKey('Escape')).toBe(false)
      expect(api.nativeOwnsKey('ArrowRight')).toBe(false)
      const pulse = { version: 1, type: 'play', key: 'GuardedKey', sequence: 1 }
      receive(pulse)
      receive(pulse)
      receive({ ...pulse, sequence: 0 })
      receive({ ...pulse, sequence: 1.5 })
      receive({ ...pulse, key: 'Escape', sequence: 2 })
      receive({ ...pulse, key: 'NumLock', sequence: 2 })
      receive({ ...pulse, version: 2, sequence: 2 })
      expect(play).toHaveBeenCalledOnce()
      api.setDesktopPlaying(false)
      receive({ ...pulse, sequence: 2 })
      expect(play).toHaveBeenCalledOnce()
      expect(api.nativeOwnsKey()).toBe(false)
    } finally {
      window.removeEventListener('littleworld:desktop-play', play)
    }
  })
  it('suspends play on native focus loss or native guard failure', async () => {
    const { api, receive, state } = await host()
    const suspend = vi.fn()
    window.addEventListener('littleworld:desktop-suspend', suspend)
    try {
      api.setDesktopPlaying(true)
      state({ enabled: true, status: 'active' })
      receive({ version: 1, type: 'suspend', reason: 'focus-lost' })
      expect(api.nativeOwnsKey()).toBe(false)
      api.setDesktopPlaying(true)
      state({ status: 'error', error: 'Guard stopped.' })
      expect(api.nativeOwnsKey()).toBe(false)
      expect(suspend).toHaveBeenCalledTimes(2)
    } finally {
      window.removeEventListener('littleworld:desktop-suspend', suspend)
    }
  })
  it('rejects denied changes and missing acknowledgements without optimistic success', async () => {
    const { api, state } = await host()
    const denied = expect(api.setKidMode(true)).rejects.toThrow('Hook unavailable')
    state({ id: 1, status: 'error', error: 'Hook unavailable' })
    await denied
    const timeout = expect(api.setKidMode(true)).rejects.toThrow('did not confirm')
    await vi.advanceTimersByTimeAsync(2500)
    await timeout
    expect(api.getDesktopSnapshot().enabled).toBe(false)
  })
  it('rejects an error acknowledgement even if enabled is still true', async () => {
    const { api, state } = await host()
    const denied = expect(api.setKidMode(true)).rejects.toThrow('Registration failed')
    state({ id: 1, enabled: true, status: 'error', error: 'Registration failed' })
    await denied
  })
  it('releases local play and rejects requests if the transport throws', async () => {
    const { api, state, postMessage } = await host()
    api.setDesktopPlaying(true)
    state({ enabled: true, status: 'active' })
    postMessage.mockImplementation(() => {
      throw new Error('Disconnected')
    })
    await expect(api.setKidMode(false)).rejects.toThrow('connection stopped')
    expect(api.nativeOwnsKey()).toBe(false)
    expect(api.getDesktopSnapshot()).toMatchObject({ enabled: false, status: 'error' })
  })
  it('disconnects listeners, heartbeat and pending requests', async () => {
    const { api, postMessage, callbacks } = await host()
    const pending = expect(api.setKidMode(true)).rejects.toThrow('connection closed')
    disconnect?.()
    disconnect = undefined
    await pending
    expect(callbacks.size).toBe(0)
    const count = postMessage.mock.calls.length
    await vi.advanceTimersByTimeAsync(3000)
    expect(postMessage).toHaveBeenCalledTimes(count)
    expect(api.nativeOwnsKey()).toBe(false)
  })
})
