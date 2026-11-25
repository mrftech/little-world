/* The parade: one calm pass through the animals, started with the Watch button
   in the play toolbar. The button and the scene live in different parts of the
   screen, so they share this tiny store, like the offline status does. */

type Snapshot = { running: boolean }

let snapshot: Snapshot = { running: false }
const listeners = new Set<() => void>()

function publish(next: Snapshot) {
  snapshot = next
  listeners.forEach((listener) => listener())
}

export function subscribeParade(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getParadeSnapshot() {
  return snapshot
}

/** How long each friend stays: arrival, its name and call, a little time to look. */
export const PARADE_STEP_MS = 7000

export function startParade() {
  if (!snapshot.running) publish({ running: true })
}

export function stopParade() {
  if (snapshot.running) publish({ running: false })
}
