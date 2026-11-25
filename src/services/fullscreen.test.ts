import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  bindPlayFullscreen,
  exitPlayFullscreen,
  releasePlayKeyboard,
  requestPlayFullscreen,
} from './fullscreen'

afterEach(() => {
  releasePlayKeyboard()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
function setup(fullscreen = false) {
  const keyboard = { lock: vi.fn(() => Promise.resolve()), unlock: vi.fn() }
  vi.stubGlobal('navigator', { keyboard })
  vi.stubGlobal('isSecureContext', true)
  const request = vi.fn(async () => {
    doc.fullscreenElement = root
  })
  const root = { requestFullscreen: request }
  const doc = Object.assign(new EventTarget(), {
    documentElement: root,
    fullscreenElement: fullscreen ? (root as typeof root | null) : null,
    hidden: false,
    exitFullscreen: vi.fn(async () => {
      doc.fullscreenElement = null
    }),
  })
  vi.stubGlobal('document', doc)
  return { request, keyboard, doc }
}
describe('default play fullscreen', () => {
  it('does not capture the keyboard for parent presentation controls', async () => {
    const { keyboard } = setup()
    expect(await requestPlayFullscreen({ lockKeyboard: false })).toBe(true)
    expect(keyboard.lock).not.toHaveBeenCalled()
    await requestPlayFullscreen()
    expect(keyboard.lock).toHaveBeenCalledOnce()
    await requestPlayFullscreen({ lockKeyboard: false })
    expect(keyboard.unlock).toHaveBeenCalledOnce()
    expect(keyboard.lock).toHaveBeenCalledOnce()
  })
  it('respects installed window modes automatically, but the parent action still requests fullscreen', async () => {
    for (const mode of ['standalone', 'minimal-ui', 'window-controls-overlay']) {
      const { request, keyboard } = setup()
      vi.stubGlobal(
        'matchMedia',
        vi.fn((query: string) => ({ matches: query === `(display-mode: ${mode})` })),
      )
      expect(await requestPlayFullscreen({ automatic: true })).toBe(true)
      expect(request).not.toHaveBeenCalled()
      expect(keyboard.lock).not.toHaveBeenCalled()
      expect(await requestPlayFullscreen()).toBe(true)
      expect(request).toHaveBeenCalledOnce()
      expect(keyboard.lock).toHaveBeenCalledWith()
      releasePlayKeyboard()
    }
  })

  it('respects legacy iOS installed launch and native fullscreen without relying on fullscreenElement', async () => {
    const { request, keyboard } = setup()
    vi.stubGlobal('navigator', { standalone: true, keyboard })
    expect(await requestPlayFullscreen({ automatic: true })).toBe(true)
    expect(request).not.toHaveBeenCalled()
    vi.stubGlobal('navigator', { keyboard })
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({ matches: query === '(display-mode: fullscreen)' })),
    )
    expect(await requestPlayFullscreen()).toBe(true)
    expect(request).not.toHaveBeenCalled()
    expect(keyboard.lock).not.toHaveBeenCalled()
  })

  it('keeps tab fullscreen automatic and checks the current display mode on each activation', async () => {
    const { request, doc, keyboard } = setup()
    let installed = true
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({ matches: installed && query === '(display-mode: standalone)' })),
    )
    await requestPlayFullscreen({ automatic: true })
    expect(request).not.toHaveBeenCalled()
    installed = false
    await requestPlayFullscreen({ automatic: true })
    expect(request).toHaveBeenCalledOnce()
    expect(keyboard.lock).toHaveBeenCalledOnce()
    releasePlayKeyboard()
    installed = true
    // An actual element fullscreen session is kept/re-locked on Resume.
    expect(doc.fullscreenElement).not.toBeNull()
    await requestPlayFullscreen({ automatic: true })
    expect(request).toHaveBeenCalledOnce()
    expect(keyboard.lock).toHaveBeenCalledTimes(2)
  })

  it('an installed-mode activation invalidates an older pending tab fullscreen request', async () => {
    const { request, keyboard, doc } = setup()
    let settle: () => void = () => undefined
    request.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          settle = () => {
            doc.fullscreenElement = doc.documentElement
            resolve()
          }
        }),
    )
    const pending = requestPlayFullscreen({ automatic: true })
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({ matches: query === '(display-mode: standalone)' })),
    )
    await requestPlayFullscreen({ automatic: true })
    settle()
    expect(await pending).toBe(false)
    expect(doc.exitFullscreen).toHaveBeenCalledOnce()
    expect(keyboard.lock).not.toHaveBeenCalled()
  })

  it('skips automatic tab fullscreen on iPhone/iPad browsers, but the parent action still requests it', async () => {
    for (const device of [
      {
        userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari/604.1',
        maxTouchPoints: 5,
      },
      {
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1',
        maxTouchPoints: 5,
      },
    ]) {
      const { request, keyboard } = setup()
      vi.stubGlobal('navigator', { keyboard, ...device })
      expect(await requestPlayFullscreen({ automatic: true })).toBe(false)
      expect(request).not.toHaveBeenCalled()
      expect(await requestPlayFullscreen({ lockKeyboard: false })).toBe(true)
      expect(request).toHaveBeenCalledOnce()
    }
    const { request, keyboard } = setup()
    vi.stubGlobal('navigator', {
      keyboard,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1',
      maxTouchPoints: 0,
    })
    expect(await requestPlayFullscreen({ automatic: true })).toBe(true)
    expect(request).toHaveBeenCalledOnce()
  })
  it('requests the entire document with browser navigation hidden', async () => {
    const { request, keyboard } = setup()
    const result = requestPlayFullscreen()
    expect(request).toHaveBeenCalledWith({ navigationUI: 'hide' })
    expect(await result).toBe(true)
    expect(keyboard.lock).toHaveBeenCalledWith()
  })
  it('does not request again when already fullscreen', async () => {
    const { request, keyboard } = setup(true)
    expect(await requestPlayFullscreen()).toBe(true)
    expect(request).not.toHaveBeenCalled()
    await requestPlayFullscreen()
    expect(keyboard.lock).toHaveBeenCalledTimes(1)
  })
  it('allows full-viewport play when the browser denies fullscreen', async () => {
    const { request, keyboard } = setup()
    request.mockRejectedValue(new Error('Denied'))
    expect(await requestPlayFullscreen()).toBe(false)
    expect(keyboard.lock).not.toHaveBeenCalled()
  })
  it('still plays when the fullscreen API is unavailable', async () => {
    vi.stubGlobal('document', { documentElement: {}, fullscreenElement: null })
    expect(await requestPlayFullscreen()).toBe(false)
  })

  it('allows fullscreen with missing, insecure, or denied keyboard lock', async () => {
    const { keyboard } = setup(true)
    vi.stubGlobal('isSecureContext', false)
    expect(await requestPlayFullscreen()).toBe(true)
    expect(keyboard.lock).not.toHaveBeenCalled()
    vi.stubGlobal('isSecureContext', true)
    keyboard.lock.mockRejectedValue(new Error('Denied'))
    expect(await requestPlayFullscreen()).toBe(true)
    await Promise.resolve()
    await requestPlayFullscreen()
    expect(keyboard.lock).toHaveBeenCalledTimes(2)
    releasePlayKeyboard()
    vi.stubGlobal('navigator', {})
    expect(await requestPlayFullscreen()).toBe(true)
  })

  it('unlocks on blur, hidden page, fullscreen exit and provider cleanup; reacquires on activation', async () => {
    const { keyboard, doc } = setup(true)
    const cleanup = bindPlayFullscreen()
    try {
      for (const cancel of [
        () => window.dispatchEvent(new Event('blur')),
        () => {
          doc.hidden = true
          doc.dispatchEvent(new Event('visibilitychange'))
          doc.hidden = false
        },
        () => {
          doc.fullscreenElement = null
          doc.dispatchEvent(new Event('fullscreenchange'))
        },
      ]) {
        await requestPlayFullscreen()
        const previous = keyboard.unlock.mock.calls.length
        cancel()
        expect(keyboard.unlock).toHaveBeenCalledTimes(previous + 1)
      }
      await requestPlayFullscreen()
    } finally {
      cleanup()
    }
    expect(keyboard.lock).toHaveBeenCalledTimes(4)
    expect(keyboard.unlock).toHaveBeenCalledTimes(4)
    expect(doc.exitFullscreen).toHaveBeenCalledOnce()
  })

  it('releases a lock which resolves after End and does not release a newer activation', async () => {
    const { keyboard } = setup(true)
    let settle: () => void = () => undefined
    keyboard.lock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve
        }),
    )
    await requestPlayFullscreen()
    exitPlayFullscreen()
    expect(keyboard.unlock).toHaveBeenCalledTimes(1)
    settle()
    await Promise.resolve()
    expect(keyboard.unlock).toHaveBeenCalledTimes(2)

    keyboard.lock.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve
        }),
    )
    await requestPlayFullscreen()
    releasePlayKeyboard()
    await requestPlayFullscreen()
    const previous = keyboard.unlock.mock.calls.length
    settle()
    await Promise.resolve()
    expect(keyboard.unlock).toHaveBeenCalledTimes(previous)
  })

  it('exits a fullscreen request that resolves after End instead of re-locking', async () => {
    const { request, keyboard, doc } = setup()
    let settle: () => void = () => undefined
    request.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          settle = () => {
            doc.fullscreenElement = doc.documentElement
            resolve()
          }
        }),
    )
    const result = requestPlayFullscreen()
    exitPlayFullscreen()
    settle()
    expect(await result).toBe(false)
    expect(doc.exitFullscreen).toHaveBeenCalledOnce()
    expect(keyboard.lock).not.toHaveBeenCalled()
  })
})
