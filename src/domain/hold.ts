/** One hold owns one completion. A release after completion is never a cancellation. */
export class HoldGesture {
  private began: number | null = null
  private completed = false

  constructor(readonly durationMs = 2000) {
    if (!Number.isFinite(durationMs) || durationMs <= 0) throw new Error('Invalid hold duration')
  }

  start(now: number) {
    if (this.began !== null || this.completed || !Number.isFinite(now)) return false
    this.began = now
    return true
  }

  sample(now: number) {
    if (this.began === null) return { progress: this.completed ? 1 : 0, complete: false }
    const progress = Math.max(0, Math.min(1, (now - this.began) / this.durationMs))
    if (progress < 1 || !Number.isFinite(progress))
      return { progress: Number.isFinite(progress) ? progress : 0, complete: false }
    this.began = null
    this.completed = true
    return { progress: 1, complete: true }
  }

  cancel() {
    const interrupted = this.began !== null
    this.began = null
    this.completed = false
    return interrupted
  }
}
