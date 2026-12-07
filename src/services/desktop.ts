import { isNativeSystemKey } from '../domain/native-keys'

type Transport = {
  postMessage: (message: unknown) => void
  addEventListener: (name: 'message', callback: (event: MessageEvent) => void) => void
  removeEventListener: (name: 'message', callback: (event: MessageEvent) => void) => void
}

type NativeWindow = Window & { __LITTLEWORLD_DESKTOP__?: number; chrome?: { webview?: Transport } }
export type DesktopSnapshot = {
  available: boolean
  enabled: boolean
  changing: boolean
  status: 'unavailable' | 'connecting' | 'off' | 'ready' | 'active' | 'error'
  error: string | null
  numLockOn: boolean | null
  capsLockOn: boolean | null
  scrollLockOn: boolean | null
}
export function isDesktopHost() {
  const native = window as NativeWindow
  return (
    native.__LITTLEWORLD_DESKTOP__ === 1 &&
    typeof native.chrome?.webview?.postMessage === 'function'
  )
}
const listeners = new Set<() => void>()
let snapshot: DesktopSnapshot = {
  available: false,
  enabled: false,
  changing: false,
  status: isDesktopHost() ? 'connecting' : 'unavailable',
  error: null,
  numLockOn: null,
  capsLockOn: null,
  scrollLockOn: null,
}
let transport: Transport | undefined
let playing = false
let sequence = 0
let requestId = 0
let heartbeat: ReturnType<typeof setInterval> | undefined
const pending = new Map<
  number,
  {
    enabled: boolean
    resolve: () => void
    reject: (error: Error) => void
    timer: ReturnType<typeof setTimeout>
  }
>()

function send(message: Record<string, unknown>) {
  try {
    transport?.postMessage({ version: 1, ...message })
  } catch {
    playing = false
    clearInterval(heartbeat)
    transport?.removeEventListener('message', receive)
    transport = undefined
    const error = new Error('The Windows host connection stopped. Kid Mode is off.')
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(error)
    }
    pending.clear()
    publish({
      ...snapshot,
      available: false,
      enabled: false,
      changing: false,
      status: 'error',
      error: error.message,
    })
    window.dispatchEvent(new Event('littleworld:desktop-suspend'))
  }
}
function publish(next: DesktopSnapshot) {
  if (JSON.stringify(snapshot) === JSON.stringify(next)) return
  snapshot = next
  listeners.forEach((listener) => listener())
}
function receive(event: MessageEvent<unknown>) {
  const value = event.data
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== 1 ||
    !('type' in value)
  )
    return
  if (value.type === 'state') {
    if (
      !('status' in value) ||
      !['off', 'ready', 'active', 'error'].includes(String(value.status)) ||
      !('enabled' in value) ||
      typeof value.enabled !== 'boolean'
    )
      return
    publish({
      available: true,
      enabled: value.enabled,
      changing: pending.size > 0,
      status: value.status as DesktopSnapshot['status'],
      error: 'error' in value && typeof value.error === 'string' ? value.error : null,
      numLockOn:
        'numLockOn' in value && typeof value.numLockOn === 'boolean' ? value.numLockOn : null,
      capsLockOn:
        'capsLockOn' in value && typeof value.capsLockOn === 'boolean' ? value.capsLockOn : null,
      scrollLockOn:
        'scrollLockOn' in value && typeof value.scrollLockOn === 'boolean'
          ? value.scrollLockOn
          : null,
    })
    if (snapshot.status === 'error' && playing) {
      playing = false
      window.dispatchEvent(new Event('littleworld:desktop-suspend'))
    }
    if ('id' in value && typeof value.id === 'number') {
      const request = pending.get(value.id)
      if (request) {
        clearTimeout(request.timer)
        pending.delete(value.id)
        publish({ ...snapshot, changing: pending.size > 0 })
        if (snapshot.enabled === request.enabled && snapshot.status !== 'error') request.resolve()
        else {
          const error = snapshot.error ?? 'Kid Mode could not change. Please try again.'
          publish({ ...snapshot, error })
          request.reject(new Error(error))
        }
      }
    }
  } else if (value.type === 'suspend') {
    playing = false
    window.dispatchEvent(new Event('littleworld:desktop-suspend'))
  } else if (
    value.type === 'play' &&
    playing &&
    snapshot.status === 'active' &&
    !document.hidden &&
    'key' in value &&
    value.key === 'GuardedKey' &&
    'sequence' in value &&
    typeof value.sequence === 'number' &&
    Number.isSafeInteger(value.sequence) &&
    value.sequence > sequence
  ) {
    sequence = value.sequence
    window.dispatchEvent(new Event('littleworld:desktop-play'))
  }
}

export function connectDesktop() {
  if (!isDesktopHost() || transport) return () => undefined
  transport = (window as NativeWindow).chrome?.webview
  transport?.addEventListener('message', receive)
  send({ type: 'hello' })
  heartbeat = setInterval(() => send({ type: 'heartbeat' }), 400)
  return () => {
    setDesktopPlaying(false)
    clearInterval(heartbeat)
    transport?.removeEventListener('message', receive)
    transport = undefined
    for (const request of pending.values()) {
      clearTimeout(request.timer)
      request.reject(new Error('The desktop connection closed.'))
    }
    pending.clear()
    publish({ ...snapshot, changing: false })
  }
}
export function subscribeDesktop(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function getDesktopSnapshot() {
  return snapshot
}
export function setDesktopPlaying(active: boolean) {
  playing = active
  send({ type: 'playState', playing: active })
}
export function nativeOwnsKey(key?: string) {
  return playing && snapshot.status === 'active' && (key === undefined || isNativeSystemKey(key))
}
export function setKidMode(enabled: boolean): Promise<void> {
  if (!transport || !snapshot.available)
    return Promise.reject(new Error('The Windows host is unavailable.'))
  const id = ++requestId
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      const error = 'The Windows host did not confirm the change. Check Kid Mode before resuming.'
      publish({ ...snapshot, changing: pending.size > 0, error })
      reject(new Error(error))
    }, 2500)
    pending.set(id, { enabled, resolve, reject, timer })
    publish({ ...snapshot, changing: true, error: null })
    send({ type: 'setKidMode', id, enabled })
  })
}
export function closeDesktop() {
  setDesktopPlaying(false)
  send({ type: 'close' })
}

export const RELEASES_URL = 'https://github.com/mrftech/little-world/releases'
export const WINDOWS_INSTALLER_URL = `${RELEASES_URL}/latest/download/LittleWorld-Setup.exe`
/** A Windows browser, where the installer is of use. */
export const onWindowsBrowser = () => !isDesktopHost() && navigator.userAgent.includes('Windows')
