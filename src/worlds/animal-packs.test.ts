import { describe, expect, it } from 'vitest'
import { CATALOGUE_ANIMALS } from '../domain/animal-catalogue'
import { FRIEND_IDS, NEW_FRIENDS } from '../domain/friends'
import { ANIMALS } from '../domain/rules'
import { DEFAULT_PACK, findPack, isPackId, nextPack, PACKS } from './animal-packs'

describe('animal packs', () => {
  it('keep new friends consistent with the catalogue', () => {
    for (const friend of NEW_FRIENDS) {
      const entry = CATALOGUE_ANIMALS.find((a) => a.id === friend.id)
      expect(entry, friend.id).toBeDefined()
      expect(entry?.name.toLowerCase()).toBe(friend.name.toLowerCase())
    }
    expect(new Set(FRIEND_IDS).size).toBe(FRIEND_IDS.length)
  })
  it('keeps the farm first, starting with the first six', () => {
    expect(PACKS[0].id).toBe(DEFAULT_PACK)
    expect(PACKS[0].friends.slice(0, 6).map((f) => f.id)).toEqual([...ANIMALS])
  })
  it('lists only packs worth visiting, without repeats inside a pack', () => {
    expect(PACKS.length).toBeGreaterThanOrEqual(8)
    for (const pack of PACKS) {
      expect(pack.friends.length).toBeGreaterThanOrEqual(4)
      expect(new Set(pack.friends.map((f) => f.id)).size).toBe(pack.friends.length)
    }
  })
  it('greets every friend by name, and introduces homes, since there are no animal sounds yet', () => {
    for (const pack of PACKS)
      for (const friend of pack.friends) {
        expect(friend.greeting).toBe(
          pack.id === 'homes'
            ? `This is ${/^[aeiou]/i.test(friend.name) ? 'an' : 'a'} ${friend.name.toLowerCase()}`
            : `Hello, ${friend.name.toLowerCase()}!`,
        )
        expect(friend.together).toBe(`Can you say ${friend.name.toLowerCase()}?`)
      }
  })
  it('cycles through every pack and validates ids', () => {
    let pack = PACKS[0]
    const seen = new Set<string>()
    for (let i = 0; i < PACKS.length; i++) {
      seen.add(pack.id)
      pack = nextPack(pack.id)
    }
    expect(seen.size).toBe(PACKS.length)
    expect(pack.id).toBe(PACKS[0].id)
    expect(isPackId('sea')).toBe(true)
    expect(isPackId('moon')).toBe(false)
  })
  it('shows curated groups, with the farm first six together first', () => {
    expect(findPack('farm').groups[0].friends.map((friend) => friend.id)).toEqual([...ANIMALS])
    // Pets starts with the furry friends, not the alphabet.
    expect(findPack('pets').groups[0].friends.map((friend) => friend.id)).toContain('rabbit')
  })
  it('puts every friend of a place in exactly one group, in group order', () => {
    for (const pack of PACKS) {
      expect(pack.groups.flatMap((group) => group.friends.map((friend) => friend.id))).toEqual(
        pack.friends.map((friend) => friend.id),
      )
      expect(new Set(pack.friends.map((friend) => friend.id)).size).toBe(pack.friends.length)
      for (const group of pack.groups) {
        expect(group.title.length).toBeGreaterThan(2)
        expect(group.title.length).toBeLessThanOrEqual(22)
        expect(group.friends.length, `${pack.id} ${group.title}`).toBeGreaterThanOrEqual(3)
        // A group is one screen of the together view, so it stays small.
        expect(group.friends.length).toBeLessThanOrEqual(6)
        // A group with a very long name stays small enough for two columns.
        if (group.friends.some((f) => f.name.split(' ').some((w) => w.length >= 10)))
          expect(group.friends.length).toBeLessThanOrEqual(4)
      }
    }
  })
})
