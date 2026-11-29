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

describe('Bangla names', () => {
  it('shows Bangla names where they exist and keeps English elsewhere', async () => {
    const { localizeFriend } = await import('./animal-packs')
    const { findGardenPack } = await import('./garden-packs')
    const rose = findGardenPack('flowers').friends[0]
    expect(localizeFriend(rose, 'bn')).toMatchObject({ name: 'গোলাপ', greeting: 'এটা একটা গোলাপ' })
    expect(localizeFriend(rose, 'en')).toBe(rose)
    const lion = { ...rose, id: 'zzz' as never, name: 'Lion', introduces: false }
    expect(localizeFriend(lion, 'bn').name).toBe('Lion')
  })
  it('has a Bangla name for every garden picture', async () => {
    const { BANGLA_NAMES } = await import('../domain/bangla')
    const { GARDEN_ITEMS } = await import('../domain/friends')
    for (const item of GARDEN_ITEMS) expect(BANGLA_NAMES[item.id]).toBeTruthy()
  })
})

describe('Bangla names for every picture', () => {
  it('has a Bangla name for every friend picture', async () => {
    const { BANGLA_NAMES } = await import('../domain/bangla')
    const { FRIEND_IDS } = await import('../domain/friends')
    for (const id of FRIEND_IDS) expect(BANGLA_NAMES[id], id).toBeTruthy()
  })
})
