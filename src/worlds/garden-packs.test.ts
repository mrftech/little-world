import { describe, expect, it } from 'vitest'
import { GARDEN_ITEMS } from '../domain/friends'
import { GARDEN_PACKS } from './garden-packs'

describe('garden packs', () => {
  it('has five places of six pictures, in groups of six or fewer', () => {
    expect(GARDEN_PACKS.map((pack) => pack.title)).toEqual([
      'Flowers',
      'Veg patch',
      'Fruit',
      'Trees',
      'Garden things',
    ])
    for (const pack of GARDEN_PACKS) {
      expect(pack.friends).toHaveLength(6)
      for (const group of pack.groups) expect(group.friends.length).toBeLessThanOrEqual(6)
    }
  })
  it('uses every garden item exactly once and introduces things rather than greeting them', () => {
    const ids = GARDEN_PACKS.flatMap((pack) => pack.friends.map((friend) => friend.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(GARDEN_ITEMS.map((item) => item.id).sort())
    const apple = GARDEN_PACKS[2].friends.find((friend) => friend.id === 'apple')
    expect(apple?.greeting).toBe('This is an apple')
    expect(GARDEN_PACKS[0].friends[0].greeting).toBe('This is a rose')
  })
})
