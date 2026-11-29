import { GARDEN_ITEMS, type FriendId } from '../domain/friends'
import type { Friend, Group } from './animal-packs'

/* The Garden's places, built the way Animal Discovery's are: each place is a
   small set of pictures (public/animals/<id>.webp) with spoken names
   (public/audio/<id>.mp3), split into named groups of six or fewer. Things in the
   garden are introduced ("This is a rose") rather than greeted. The names live in
   src/domain/friends.ts, which the name-clip script reads. */

export type GardenPlaceId = 'flowers' | 'veg' | 'fruit' | 'trees' | 'things'

export type GardenPack = {
  id: GardenPlaceId
  title: string
  friends: readonly Friend[]
  groups: readonly Group[]
}

const NAMES: Record<string, string> = Object.fromEntries(
  GARDEN_ITEMS.map((item) => [item.id, item.name]),
)

function item(id: string): Friend {
  const name = NAMES[id]
  return {
    id: id as FriendId,
    name,
    introduces: true,
    greeting: `This is ${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`,
    together: `Can you say ${name.toLowerCase()}?`,
  }
}

type Spec = { id: GardenPlaceId; title: string; groups: { title: string; ids: string[] }[] }
const SPECS: readonly Spec[] = [
  {
    id: 'flowers',
    title: 'Flowers',
    groups: [
      { title: 'Garden flowers', ids: ['rose', 'daisy', 'tulip', 'poppy'] },
      { title: 'Tall flowers', ids: ['sunflower', 'lavender'] },
    ],
  },
  {
    id: 'veg',
    title: 'Veg patch',
    groups: [
      {
        title: 'Veg patch',
        ids: ['carrot', 'pea', 'tomato', 'pumpkin', 'potato', 'onion'],
      },
    ],
  },
  {
    id: 'fruit',
    title: 'Fruit',
    groups: [
      { title: 'Fruit', ids: ['strawberry', 'apple', 'pear', 'cherry'] },
      { title: 'More fruit', ids: ['grape', 'banana'] },
    ],
  },
  {
    id: 'trees',
    title: 'Trees',
    groups: [{ title: 'Trees', ids: ['oak', 'pine', 'apple-tree', 'palm', 'willow', 'birch'] }],
  },
  {
    id: 'things',
    title: 'Garden things',
    groups: [
      { title: 'Tools', ids: ['watering-can', 'spade', 'wheelbarrow', 'rake'] },
      { title: 'For planting', ids: ['seed-packet', 'flower-pot'] },
    ],
  },
]

export const GARDEN_PACKS: readonly GardenPack[] = SPECS.map((spec) => {
  const groups = spec.groups.map((group) => ({
    title: group.title,
    friends: group.ids.map(item),
  }))
  return {
    id: spec.id,
    title: spec.title,
    friends: groups.flatMap((group) => group.friends),
    groups,
  }
})
export const DEFAULT_GARDEN_PLACE: GardenPlaceId = 'flowers'
export const GARDEN_PLACE_IDS: readonly GardenPlaceId[] = GARDEN_PACKS.map((pack) => pack.id)

export function isGardenPlace(value: unknown): value is GardenPlaceId {
  return typeof value === 'string' && (GARDEN_PLACE_IDS as readonly string[]).includes(value)
}
export function findGardenPack(id: GardenPlaceId): GardenPack {
  return GARDEN_PACKS.find((pack) => pack.id === id) ?? GARDEN_PACKS[0]
}
