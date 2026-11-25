import { registerSW } from 'virtual:pwa-register'
import { isDesktopHost } from './desktop'
export type OfflineState = 'preparing' | 'ready' | 'failed' | 'unsupported'
type Snapshot = { state: OfflineState; updateReady: boolean; updating: boolean }
let snapshot: Snapshot = {
  state: isDesktopHost() ? 'ready' : import.meta.env.DEV ? 'unsupported' : 'preparing',
  updateReady: false,
  updating: false,
}
let activateWaiting: (() => Promise<void>) | undefined
// Only the window whose caregiver asked for the update may reload. Another
// window can be in active play when the new worker takes control.
let updateRequested = false
let controlledByUpdate = false
// True only while this window shows welcome with no play session or dialog.
let autoUpdateAllowed = false
let lastUpdateCheck = 0
const AUTO_UPDATE_KEY = 'littleworld.autoUpdateAt'
const AUTO_UPDATE_RETRY_MS = 60000
const UPDATE_CHECK_INTERVAL_MS = 60000

/** One automatic attempt per window per minute, so an update that cannot
 * activate never becomes a reload loop. Update now remains available. */
function claimAutoUpdate() {
  try {
    const last = Number(sessionStorage.getItem(AUTO_UPDATE_KEY))
    if (Number.isFinite(last) && last > 0 && Date.now() - last < AUTO_UPDATE_RETRY_MS) return false
    sessionStorage.setItem(AUTO_UPDATE_KEY, String(Date.now()))
    return true
  } catch {
    // Without session storage there is no loop guard; leave it to the button.
    return false
  }
}
function maybeAutoUpdate() {
  if (!autoUpdateAllowed || !snapshot.updateReady || updateRequested) return
  if (claimAutoUpdate()) applyOfflineUpdate()
}
/** Welcome reports when a reload cannot interrupt play or a caregiver task. */
export function setAutoUpdateAllowed(allowed: boolean) {
  autoUpdateAllowed = allowed
  maybeAutoUpdate()
}
function checkForUpdate() {
  if (document.hidden || !registration || !navigator.onLine) return
  const now = Date.now()
  if (now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) return
  lastUpdateCheck = now
  void registration.update().catch(() => undefined)
}
const listeners = new Set<() => void>()
let registration: ServiceWorkerRegistration | undefined
let started = false
let preparationDeadline: ReturnType<typeof setTimeout> | undefined
type Asset = { url: string; revision: string | null }
function isAsset(value: unknown): value is Asset {
  if (
    !value ||
    typeof value !== 'object' ||
    !('url' in value) ||
    typeof value.url !== 'string' ||
    !('revision' in value)
  )
    return false
  return (
    !value.url.includes('..') &&
    !value.url.startsWith('/') &&
    /^[\w./-]+\.(html|js|css|mp3|svg|png|webp|webmanifest|woff2|txt|json)$/.test(value.url) &&
    (value.revision === null ||
      (typeof value.revision === 'string' && /^[a-f0-9]{32}$/.test(value.revision)))
  )
}
async function readInventory(): Promise<Asset[]> {
  const response = await fetch('/offline-assets.json')
  if (!response.ok) throw new Error('Inventory unavailable')
  const inventory: unknown = await response.json()
  if (
    !inventory ||
    typeof inventory !== 'object' ||
    !('version' in inventory) ||
    inventory.version !== __BUILD_ID__ ||
    !('files' in inventory) ||
    !Array.isArray(inventory.files) ||
    !inventory.files.every(isAsset)
  )
    throw new Error('Inventory invalid')
  return inventory.files
}
function publish(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next }
  if (snapshot.state !== 'preparing') clearTimeout(preparationDeadline)
  listeners.forEach((listener) => listener())
}
function beginPreparation() {
  clearTimeout(preparationDeadline)
  publish({ state: 'preparing' })
  preparationDeadline = setTimeout(() => {
    if (snapshot.state === 'preparing') publish({ state: 'failed' })
  }, 20000)
}
export function subscribeOffline(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function getOfflineSnapshot() {
  return snapshot
}

export async function verifyOffline() {
  if (isDesktopHost()) {
    publish({ state: 'ready' })
    return
  }
  if (import.meta.env.DEV || !('serviceWorker' in navigator) || !('caches' in window)) {
    publish({ state: 'unsupported' })
    return
  }
  if (!navigator.serviceWorker.controller) {
    publish({ state: 'preparing' })
    return
  }
  try {
    const files = await readInventory()
    const names = (await caches.keys()).filter((name) => name.startsWith('workbox-precache'))
    const cachedPaths = new Set<string>()
    for (const name of names) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) {
        const url = new URL(request.url)
        if (url.origin === location.origin) {
          const cached = await cache.match(request)
          if (cached?.ok)
            cachedPaths.add(`${url.pathname}:${url.searchParams.get('__WB_REVISION__') ?? ''}`)
        }
      }
    }
    if (!files.every((file) => cachedPaths.has(`/${file.url}:${file.revision ?? ''}`)))
      throw new Error('Incomplete cache')
    publish({ state: 'ready' })
  } catch {
    publish({ state: 'failed' })
  }
}
export function startOffline() {
  if (isDesktopHost()) return
  if (started) return
  started = true
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) {
    publish({ state: 'unsupported' })
    return
  }
  beginPreparation()
  activateWaiting = registerSW({
    immediate: true,
    onNeedRefresh: () => {
      publish({ updateReady: true })
      maybeAutoUpdate()
    },
    onNeedReload: () => {
      controlledByUpdate = true
      if (updateRequested) window.location.reload()
      else {
        // Another window applied it. This one follows when it is next safe.
        publish({ updateReady: true })
        maybeAutoUpdate()
      }
    },
    onOfflineReady: () => {
      void verifyOffline()
    },
    onRegisteredSW: (_, value) => {
      registration = value
      const watchInstall = () => {
        const worker = value?.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'redundant' && !value?.active) publish({ state: 'failed' })
        })
      }
      value?.addEventListener('updatefound', watchInstall)
      watchInstall()
      void verifyOffline()
    },
    onRegisterError: () => publish({ state: 'failed' }),
  })
  let hadController = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first worker claiming a fresh page is not an update; a later change is.
    if (hadController) {
      controlledByUpdate = true
      if (updateRequested) window.location.reload()
      else {
        publish({ updateReady: true })
        maybeAutoUpdate()
      }
    }
    hadController = true
    void verifyOffline()
  })
  // Browsers look for a new version on navigation only; an installed app can
  // stay open for days, so also look when it returns to view.
  document.addEventListener('visibilitychange', checkForUpdate)
  window.addEventListener('pageshow', checkForUpdate)
  window.addEventListener('offline', () => {
    if (snapshot.state === 'preparing') publish({ state: 'failed' })
  })
}
/** Caregiver-requested update from a screen with no active play. Activates the
 * waiting version and reloads this window only. */
export function applyOfflineUpdate() {
  if (!snapshot.updateReady || updateRequested) return
  updateRequested = true
  publish({ updating: true })
  if (controlledByUpdate) {
    // Another window already activated the new version.
    window.location.reload()
    return
  }
  if (!registration?.waiting) {
    // Nothing is waiting any more, so the newest version is already active.
    window.location.reload()
    return
  }
  void activateWaiting?.()
  // The takeover normally reloads within moments. If no event arrives (for
  // example the waiting worker was already replaced), a reload still fetches
  // whatever version is current.
  setTimeout(() => window.location.reload(), 5000)
}
export async function retryOffline() {
  beginPreparation()
  try {
    if (
      !registration ||
      (!registration.active && !registration.installing && !registration.waiting)
    ) {
      registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    } else {
      await registration.update()
    }
    if (navigator.serviceWorker.controller && navigator.onLine) {
      const files = await readInventory()
      await Promise.all(
        files.map(async (file) => {
          const response = await fetch(`/${file.url}`)
          if (!response.ok) throw new Error('Asset unavailable')
        }),
      )
    }
    await verifyOffline()
  } catch {
    publish({ state: 'failed' })
  }
}
