import { isDesktopHost } from './desktop'

type KeyboardLock = {
  lock: (codes?: string[]) => Promise<void>
  unlock: () => void
}

let intent = 0
let wantsFullscreen = false
let activeLock: { keyboard: KeyboardLock } | null = null

function unlock(keyboard: KeyboardLock) {
  try {
    keyboard.unlock()
  } catch {
    /* Browser support may disappear during teardown. */
  }
}

function requestPlayKeyboardLock() {
  const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard
  if (
    !window.isSecureContext ||
    !document.fullscreenElement ||
    document.hidden ||
    typeof keyboard?.lock !== 'function' ||
    typeof keyboard.unlock !== 'function' ||
    activeLock?.keyboard === keyboard
  )
    return

  const attempt = { keyboard }
  activeLock = attempt
  try {
    void keyboard
      .lock()
      .then(() => {
        // A pending lock can settle after blur/end. Do not release a newer play
        // lock on the same controller; it belongs to the new play activation.
        if (activeLock?.keyboard !== keyboard) unlock(keyboard)
      })
      .catch(() => {
        if (activeLock === attempt) activeLock = null
      })
  } catch {
    if (activeLock === attempt) activeLock = null
  }
}

/** Also invalidate a pending fullscreen request when play loses focus or ends. */
export function releasePlayKeyboard() {
  intent++
  wantsFullscreen = false
  const previous = activeLock
  activeLock = null
  if (previous) unlock(previous.keyboard)
}

function exitFullscreen() {
  if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    try {
      void document.exitFullscreen().catch(() => undefined)
    } catch {
      /* Already exited. */
    }
  }
}

export function exitPlayFullscreen() {
  releasePlayKeyboard()
  exitFullscreen()
}

/** Bind once per provider, independently of play-state renders. */
export function bindPlayFullscreen() {
  const exited = () => {
    if (!document.fullscreenElement) releasePlayKeyboard()
  }
  const hidden = () => {
    if (document.hidden) releasePlayKeyboard()
  }
  window.addEventListener('blur', releasePlayKeyboard)
  document.addEventListener('visibilitychange', hidden)
  document.addEventListener('fullscreenchange', exited)
  return () => {
    window.removeEventListener('blur', releasePlayKeyboard)
    document.removeEventListener('visibilitychange', hidden)
    document.removeEventListener('fullscreenchange', exited)
    exitPlayFullscreen()
  }
}

function matchesDisplayMode(mode: string) {
  return (
    typeof window.matchMedia === 'function' && window.matchMedia(`(display-mode: ${mode})`).matches
  )
}

function hasAppWindow() {
  return (
    ['standalone', 'minimal-ui', 'window-controls-overlay'].some(matchesDisplayMode) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

/** Call directly from a user activation. Automatic calls respect the current
 * app window; true means the requested presentation is already satisfied. */
export function requestPlayFullscreen({
  automatic = false,
  lockKeyboard = true,
}: { automatic?: boolean; lockKeyboard?: boolean } = {}): Promise<boolean> {
  if (!lockKeyboard) releasePlayKeyboard()
  if (isDesktopHost()) {
    releasePlayKeyboard()
    return Promise.resolve(true)
  }
  if (
    !document.fullscreenElement &&
    (matchesDisplayMode('fullscreen') || (automatic && hasAppWindow()))
  ) {
    // Manifest/browser fullscreen is independent of the element Fullscreen API.
    // Invalidate older requests without adding a second fullscreen layer.
    releasePlayKeyboard()
    return Promise.resolve(true)
  }
  const activation = ++intent
  wantsFullscreen = true
  const entered = () => {
    if (activation !== intent || document.hidden) {
      if (!wantsFullscreen) exitFullscreen()
      return false
    }
    if (lockKeyboard) requestPlayKeyboardLock()
    return true
  }
  if (document.fullscreenElement) return Promise.resolve(entered())
  if (typeof document.documentElement.requestFullscreen !== 'function')
    return Promise.resolve(false)
  try {
    return document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(entered)
      .catch(() => false)
  } catch {
    return Promise.resolve(false)
  }
}
