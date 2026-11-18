import { describe, expect, it } from 'vitest'
import { HoldGesture } from './hold'

describe('continuous hold gesture', () => {
  it('requires a fresh uninterrupted duration after early release', () => {
    const hold = new HoldGesture(2000)
    expect(hold.start(100)).toBe(true)
    expect(hold.sample(1100)).toEqual({ progress: 0.5, complete: false })
    expect(hold.cancel()).toBe(true)
    expect(hold.sample(5000)).toEqual({ progress: 0, complete: false })
    expect(hold.start(5000)).toBe(true)
    expect(hold.sample(6999).complete).toBe(false)
    expect(hold.sample(7000)).toEqual({ progress: 1, complete: true })
  })

  it('does not restart or complete twice while held; release after completion is not cancel', () => {
    const hold = new HoldGesture()
    hold.start(0)
    expect(hold.start(1900)).toBe(false)
    expect(hold.sample(2000).complete).toBe(true)
    expect(hold.start(2001)).toBe(false)
    expect(hold.sample(4000)).toEqual({ progress: 1, complete: false })
    expect(hold.cancel()).toBe(false)
    expect(hold.start(4001)).toBe(true)
  })

  it('uses elapsed time rather than frame counts and rejects invalid timing', () => {
    const hold = new HoldGesture()
    expect(hold.start(NaN)).toBe(false)
    expect(hold.start(100)).toBe(true)
    expect(hold.sample(-100)).toEqual({ progress: 0, complete: false })
    expect(hold.sample(NaN)).toEqual({ progress: 0, complete: false })
    expect(hold.sample(10000)).toEqual({ progress: 1, complete: true })
    for (const duration of [0, -1, NaN, Infinity]) expect(() => new HoldGesture(duration)).toThrow()
  })
})
