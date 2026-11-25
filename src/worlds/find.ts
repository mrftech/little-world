/* Find the animal is started from the play toolbar and shown in the scene, so
   the two share this tiny store, like the parade does. */

type Snapshot = { active: boolean }

let snapshot: Snapshot = { active: false }
const listeners = new Set<() => void>()

function publish(next: Snapshot) {
  snapshot = next
  listeners.forEach((listener) => listener())
}

export function subscribeFind(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getFindSnapshot() {
  return snapshot
}

export function startFind() {
  if (!snapshot.active) publish({ active: true })
}

export function stopFind() {
  if (snapshot.active) publish({ active: false })
}
