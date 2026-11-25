import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getParadeSnapshot,
  PARADE_STEP_MS,
  startParade,
  stopParade,
  subscribeParade,
} from './parade'

afterEach(() => stopParade())

describe('parade state', () => {
  it('starts stopped and notifies subscribers only when it really changes', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeParade(listener)
    expect(getParadeSnapshot().running).toBe(false)
    stopParade()
    expect(listener).not.toHaveBeenCalled()
    startParade()
    startParade()
    expect(getParadeSnapshot().running).toBe(true)
    expect(listener).toHaveBeenCalledTimes(1)
    stopParade()
    stopParade()
    expect(getParadeSnapshot().running).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
    startParade()
    expect(listener).toHaveBeenCalledTimes(2)
  })
  it('gives each friend a few seconds, long enough to look and listen', () => {
    expect(PARADE_STEP_MS).toBeGreaterThanOrEqual(5000)
    expect(PARADE_STEP_MS).toBeLessThanOrEqual(10000)
  })
})
