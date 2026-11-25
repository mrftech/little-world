import { describe, expect, it } from 'vitest'
import { CHOICE_COUNTS, pickRound, ROUND_COUNT, shuffle } from './find'
import { ANIMALS, type AnimalId } from './rules'

/** A small seeded generator, so these tests are repeatable. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('find the animal rounds', () => {
  it('always offers the mystery animal among distinct choices of the requested size', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (const count of CHOICE_COUNTS) {
        const round = pickRound(seeded(seed), [], count)
        expect(round.choices).toHaveLength(count)
        expect(new Set(round.choices).size).toBe(count)
        expect(round.choices).toContain(round.target)
        for (const animal of round.choices) expect(ANIMALS).toContain(animal)
      }
  })
  it('does not repeat a mystery animal until all six have been heard', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const rng = seeded(seed)
      const heard: AnimalId[] = []
      for (let round = 0; round < ANIMALS.length; round++) {
        const next = pickRound(rng, heard, 3)
        expect(heard).not.toContain(next.target)
        heard.push(next.target)
      }
      expect(new Set(heard).size).toBe(ANIMALS.length)
      // With everyone heard, the next round may use any animal again.
      expect(ANIMALS).toContain(pickRound(rng, heard, 3).target)
    }
  })
  it('covers a whole game of rounds without repeats, whatever the choice count', () => {
    expect(ROUND_COUNT).toBeLessThanOrEqual(ANIMALS.length)
  })
  it('does not let the answer sit in one place', () => {
    const places = new Set<number>()
    for (let seed = 1; seed <= 80; seed++) {
      const round = pickRound(seeded(seed), [], 3)
      places.add(round.choices.indexOf(round.target))
    }
    expect(places).toEqual(new Set([0, 1, 2]))
  })
  it('shuffles into a permutation without changing the input', () => {
    const input = [1, 2, 3, 4, 5, 6]
    const result = shuffle(input, seeded(7))
    expect(input).toEqual([1, 2, 3, 4, 5, 6])
    expect([...result].sort()).toEqual(input)
  })
})
