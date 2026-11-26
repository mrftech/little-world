import { describe, expect, it } from 'vitest'
import {
  ANIMAL_GROUPS,
  ANIMAL_HOMES,
  ANIMAL_PARTS,
  CATALOGUE_ANIMALS,
  HABITATS,
  YOUNG_ANIMALS,
} from './animal-catalogue'

const ids = new Set(CATALOGUE_ANIMALS.map((a) => a.id))

describe('animal catalogue', () => {
  it('has unique kebab-case ids and unique names', () => {
    expect(ids.size).toBe(CATALOGUE_ANIMALS.length)
    expect(new Set(CATALOGUE_ANIMALS.map((a) => a.name)).size).toBe(CATALOGUE_ANIMALS.length)
    for (const a of CATALOGUE_ANIMALS) expect(a.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })

  it('puts every animal in at least one habitat, and habitats agree with animals', () => {
    for (const a of CATALOGUE_ANIMALS) expect(a.habitats.length).toBeGreaterThan(0)
    for (const h of HABITATS) {
      expect(new Set(h.animals).size).toBe(h.animals.length)
      for (const id of h.animals) {
        const animal = CATALOGUE_ANIMALS.find((a) => a.id === id)
        expect(animal, `${h.id}: ${id}`).toBeDefined()
        expect(animal?.habitats).toContain(h.id)
      }
    }
    for (const a of CATALOGUE_ANIMALS) {
      for (const hid of a.habitats) {
        expect(HABITATS.find((h) => h.id === hid)?.animals, `${a.id} in ${hid}`).toContain(a.id)
      }
    }
  })

  it('keeps habitat packs a calm size', () => {
    for (const h of HABITATS) {
      expect(h.animals.length).toBeGreaterThanOrEqual(6)
      expect(h.animals.length).toBeLessThanOrEqual(24)
    }
  })

  it('has a first tier that is small enough to illustrate first', () => {
    const first = CATALOGUE_ANIMALS.filter((a) => a.tier === 1)
    expect(first.length).toBeGreaterThanOrEqual(30)
    expect(first.length).toBeLessThanOrEqual(60)
  })

  it('keeps young animals, homes, groups and parts pointing at real animals', () => {
    for (const y of YOUNG_ANIMALS) {
      expect(y.parents.length).toBeGreaterThan(0)
      for (const p of y.parents) expect(ids.has(p), `${y.id} -> ${p}`).toBe(true)
    }
    for (const table of [ANIMAL_HOMES, ANIMAL_GROUPS, ANIMAL_PARTS]) {
      expect(new Set(table.map((t) => t.id)).size).toBe(table.length)
      for (const t of table) {
        for (const id of t.animals) expect(ids.has(id), `${t.id} -> ${id}`).toBe(true)
      }
    }
  })
})
