import { describe, expect, it } from 'vitest'
import { WORLDS } from '../domain/rules'
import { DEFAULT_WIND_DOWN_PROMPT, findWorld, WORLD_REGISTRY } from './registry'

describe('world registry', () => {
  it('presents every domain world once, in domain order', () => {
    expect(WORLD_REGISTRY.map((world) => world.id)).toEqual(WORLDS.map((world) => world.id))
  })
  it('gives each world a scene, dock label, icon, and its own wind-down prompt', () => {
    const prompts = new Set<string>()
    for (const world of WORLD_REGISTRY) {
      expect(world.Scene).toBeTypeOf('function')
      expect(world.Icon).toBeTruthy()
      expect(world.shortName.trim()).not.toBe('')
      expect(world.windDownPrompt.trim()).not.toBe('')
      expect(world.windDownPrompt).not.toBe(DEFAULT_WIND_DOWN_PROMPT)
      prompts.add(world.windDownPrompt)
    }
    expect(prompts.size).toBe(WORLD_REGISTRY.length)
  })
  it('lets a world add its own play-toolbar tools, the Garden, Animals and Shapes so far', () => {
    expect(WORLD_REGISTRY.filter((world) => world.Tools).map((world) => world.id)).toEqual([
      'garden',
      'animals',
      'shapes',
    ])
  })
  it('finds known worlds and rejects unknown or missing ids', () => {
    expect(findWorld('animals')?.title).toBe('Animal Discovery')
    expect(findWorld('unknown')).toBeUndefined()
    expect(findWorld(undefined)).toBeUndefined()
  })
})
