import { describe, expect, it } from 'vitest'
import {
  appendBounded,
  clampPoint,
  InputBudget,
  isPlayKey,
  isSinglePlayKey,
  LIMITS,
  WORLDS,
} from './rules'

describe('shared input rules', () => {
  it('drops floods instead of building a backlog, then refills at the fixed rate', () => {
    const budget = new InputBudget(0)
    expect(Array.from({ length: 10000 }, () => budget.admit(0)).filter(Boolean)).toHaveLength(
      LIMITS.burst,
    )
    expect(budget.admit(100)).toBe(false)
    expect(budget.admit(167)).toBe(true)
    expect(budget.admit(167)).toBe(false)
    expect(budget.admit(-1000)).toBe(false)
    expect(budget.admit(NaN)).toBe(false)
    expect(Array.from({ length: 20 }, () => budget.admit(1167)).filter(Boolean)).toHaveLength(
      LIMITS.burst,
    )
  })
  it('bounds sixty seconds of 100-event-per-second input', () => {
    const budget = new InputBudget(0)
    let admitted = 0
    for (let ms = 0; ms < 60000; ms += 10) if (budget.admit(ms)) admitted += 1
    expect(admitted).toBeLessThanOrEqual(3 + 60 * LIMITS.actionsPerSecond)
    expect(admitted).toBeGreaterThan(350)
  })
  it('never grows an entity collection beyond its limit', () => {
    let items: number[] = []
    for (let i = 0; i < 1000; i++) items = appendBounded(items, i, LIMITS.plants)
    expect(items).toHaveLength(24)
    expect(items[0]).toBe(976)
  })
  it('keeps full hit targets in the scene and recovers invalid coordinates', () => {
    expect(clampPoint({ x: -1, y: 2 }, 400, 200, 80)).toEqual({ x: 0.1, y: 0.8 })
    expect(clampPoint({ x: NaN, y: Infinity })).toEqual({ x: 0.5, y: 0.5 })
    expect(clampPoint({ x: 1, y: 0 }, 20, 20, 80)).toEqual({ x: 0.5, y: 0.5 })
  })
  it('accepts single named keys and keeps combinations, repeat, Escape and composition out of play', () => {
    const key = {
      key: 'a',
      repeat: false,
      isComposing: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: false,
    }
    for (const name of [
      'a',
      '1',
      ' ',
      'Enter',
      'Tab',
      'F1',
      'F2',
      'F12',
      'F24',
      'Pause',
      'ScrollLock',
      'PrintScreen',
      'CapsLock',
      'NumLock',
      'ContextMenu',
      'Backspace',
      'Delete',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      'ArrowLeft',
    ])
      expect(isPlayKey({ ...key, key: name }), name).toBe(true)
    for (const patch of [
      { repeat: true },
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { shiftKey: true },
      { isComposing: true },
      { key: 'Escape' },
      { key: 'Dead' },
      { key: 'Process' },
      { key: 'Unidentified' },
      { key: '' },
    ])
      expect(isPlayKey({ ...key, ...patch })).toBe(false)
    expect(isSinglePlayKey({ ...key, repeat: true })).toBe(true)
  })
  it('treats a modifier pressed alone as a single key, without interpreting modified second keys', () => {
    const base = {
      repeat: false,
      isComposing: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      shiftKey: false,
    }
    for (const [key, flag] of [
      ['Control', 'ctrlKey'],
      ['Alt', 'altKey'],
      ['Meta', 'metaKey'],
      ['Shift', 'shiftKey'],
    ] as const) {
      expect(isPlayKey({ ...base, key, [flag]: true })).toBe(true)
      expect(isPlayKey({ ...base, key: 'F1', [flag]: true })).toBe(false)
    }
  })
})

it('keeps world ids in the form the Windows host recognizes', () => {
  // desktop/LittleWorld.Windows/BridgeProtocol.cs arms the key guard on /play/<id>.
  for (const world of WORLDS) expect(world.id).toMatch(/^[a-z0-9-]+$/)
})
