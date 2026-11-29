import { HABITATS, type HabitatId } from '../domain/animal-catalogue'
import { BANGLA_NAMES, type NameLanguage } from '../domain/bangla'
import { NEW_FRIENDS, type FriendId } from '../domain/friends'
import { ANIMALS, ANIMAL_NAMES, type AnimalId } from '../domain/rules'

/** One animal in a pack: its picture and spoken name share the id. Tapping it says
 * its name; real animal sounds are planned for later. */
export type Friend = {
  id: FriendId
  name: string
  /** Shown and announced when the friend is tapped. */
  greeting: string
  /** The caregiver prompt under the name. */
  together: string
  /** True for things that are introduced ("This is a rose") rather than greeted. */
  introduces: boolean
}

const NEW_NAMES: Record<string, string> = Object.fromEntries(
  NEW_FRIENDS.map((friend) => [friend.id, friend.name]),
)

/** Homes are things, not animals, so they are introduced rather than greeted. */
const HOME_IDS: ReadonlySet<string> = new Set([
  'nest',
  'burrow',
  'den',
  'cave',
  'beehive',
  'anthill',
  'birdhouse',
  'aquarium',
  'cage',
])

function friend(id: FriendId): Friend {
  const name = (ANIMALS as readonly string[]).includes(id)
    ? ANIMAL_NAMES[id as AnimalId]
    : NEW_NAMES[id]
  return {
    id,
    name,
    introduces: HOME_IDS.has(id),
    greeting: HOME_IDS.has(id)
      ? `This is ${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`
      : `Hello, ${name.toLowerCase()}!`,
    together: `Can you say ${name.toLowerCase()}?`,
  }
}

/** The friend as it is shown and said in the chosen language. A picture with no
 * Bangla name yet stays in English, matching its spoken clip. */
export function localizeFriend(friend: Friend, language: NameLanguage): Friend {
  const name = language === 'bn' ? BANGLA_NAMES[friend.id] : undefined
  if (!name) return friend
  return {
    ...friend,
    name,
    greeting: friend.introduces ? `এটা একটা ${name}` : `হ্যালো, ${name}!`,
    together: `বলো তো, ${name}!`,
  }
}
export function localizePack<P extends { friends: readonly Friend[]; groups: readonly Group[] }>(
  pack: P,
  language: NameLanguage,
): P {
  if (language !== 'bn') return pack
  return {
    ...pack,
    friends: pack.friends.map((friend) => localizeFriend(friend, language)),
    groups: pack.groups.map((group) => ({
      ...group,
      friends: group.friends.map((friend) => localizeFriend(friend, language)),
    })),
  }
}

export type Group = { title: string; friends: readonly Friend[] }

export type Pack = {
  id: HabitatId
  title: string
  /** Every friend, in the order of the groups below. */
  friends: readonly Friend[]
  /** Friends who belong together (the big cats, the shore creatures...), each
   * group small enough for one screen of the together view. */
  groups: readonly Group[]
}

const READY = new Set<string>([...ANIMALS, ...NEW_FRIENDS.map((f) => f.id)])
/** The Farm pack keeps the first six friends first, so nothing a child knew moves. */
const FARM_FIRST: readonly FriendId[] = [...ANIMALS, 'goat', 'donkey', 'chicken']
/** A pack needs enough friends to be worth a visit. */
const MIN_FRIENDS = 4

/** Meaningful groups for each place, so the together view reads as a little scene
 * instead of an alphabet. Any friend left out joins a final group, so a new picture
 * is never lost. */
type GroupSpec = { title: string; ids: readonly string[] }
const GROUPS: Record<HabitatId, readonly GroupSpec[]> = {
  farm: [
    { title: 'Farm friends', ids: ['cow', 'sheep', 'pig', 'horse', 'duck', 'dog'] },
    { title: 'More farm friends', ids: ['goat', 'donkey', 'chicken'] },
  ],
  pets: [
    { title: 'Furry pets', ids: ['cat', 'dog', 'rabbit', 'hamster', 'guinea-pig', 'gerbil'] },
    { title: 'More pets', ids: ['horse', 'pony', 'mouse', 'rat', 'lizard', 'turtle'] },
    { title: 'Birds and fish', ids: ['parakeet', 'parrot', 'duck', 'fish', 'goldfish'] },
  ],
  safari: [
    { title: 'Big friends', ids: ['elephant', 'giraffe', 'zebra', 'lion'] },
    { title: 'Strong friends', ids: ['hippopotamus', 'rhinoceros', 'gorilla', 'baboon'] },
    { title: 'Fast friends', ids: ['cheetah', 'leopard', 'gazelle', 'ostrich', 'aardvark'] },
  ],
  forest: [
    { title: 'Big forest friends', ids: ['bear', 'polar-bear', 'wolf', 'fox', 'bobcat', 'lynx'] },
    { title: 'Woodland friends', ids: ['deer', 'reindeer', 'bison', 'beaver', 'opossum', 'bat'] },
    {
      title: 'Little forest friends',
      ids: ['squirrel', 'chipmunk', 'groundhog', 'badger', 'raccoon', 'skunk'],
    },
  ],
  jungle: [
    { title: 'Jungle friends', ids: ['tiger', 'jaguar', 'leopard', 'panda', 'sloth', 'koala'] },
    { title: 'Monkeys', ids: ['monkey', 'chimpanzee', 'gorilla', 'lemur'] },
    { title: 'Faraway friends', ids: ['kangaroo', 'camel', 'capybara', 'anteater'] },
  ],
  birds: [
    { title: 'Farm and pond', ids: ['chicken', 'duck', 'goose', 'turkey', 'swan', 'pigeon'] },
    { title: 'Garden birds', ids: ['robin', 'jay', 'crow', 'parakeet', 'parrot', 'penguin'] },
    { title: 'Big birds', ids: ['eagle', 'hawk', 'vulture', 'owl', 'crane', 'ostrich'] },
    { title: 'Bright birds', ids: ['hummingbird', 'peacock', 'toucan', 'seagull'] },
  ],
  sea: [
    {
      title: 'Big swimmers',
      ids: ['dolphin', 'whale', 'shark', 'seal', 'sea-lion', 'sea-otter'],
    },
    {
      title: 'Little swimmers',
      ids: ['fish', 'seahorse', 'octopus', 'sea-turtle', 'starfish', 'penguin'],
    },
    {
      title: 'By the shore',
      ids: ['crab', 'lobster', 'shrimp', 'clam', 'sea-anemone', 'barnacle'],
    },
  ],
  bugs: [
    { title: 'Bright bugs', ids: ['butterfly', 'bee', 'ladybug', 'ant', 'beetle', 'firefly'] },
    { title: 'Hoppers and munchers', ids: ['grasshopper', 'caterpillar', 'cricket', 'worm'] },
    { title: 'Flying bugs', ids: ['dragonfly', 'moth', 'fly', 'mosquito'] },
    { title: 'Creepy-crawlies', ids: ['snail', 'spider', 'scorpion'] },
  ],
  babies: [
    { title: 'Farm babies', ids: ['calf', 'lamb', 'piglet', 'foal', 'kid', 'chick'] },
    { title: 'More babies', ids: ['puppy', 'kitten', 'fawn', 'cub', 'tadpole'] },
  ],
  homes: [
    { title: 'Wild homes', ids: ['nest', 'burrow', 'den', 'cave', 'beehive', 'anthill'] },
    { title: 'Homes we make', ids: ['birdhouse', 'aquarium', 'cage'] },
  ],
  reptiles: [
    { title: 'Frogs and lizards', ids: ['frog', 'toad', 'salamander', 'lizard'] },
    {
      title: 'Shells and scales',
      ids: ['snake', 'turtle', 'tortoise', 'sea-turtle', 'alligator', 'crocodile'],
    },
  ],
}

/** The groups of a place: the curated ones first, in order, then anyone left over. */
function groupFriends(id: HabitatId, ids: readonly FriendId[]): Group[] {
  const members = new Set<string>(ids)
  const used = new Set<string>()
  const specs = GROUPS[id]
    .map((spec) => ({
      title: spec.title,
      ids: spec.ids.filter((member) => members.has(member) && !used.has(member)),
    }))
    .filter((spec) => spec.ids.length > 0)
  for (const spec of specs) for (const member of spec.ids) used.add(member)
  const rest = ids.filter((member) => !used.has(member))
  if (rest.length > 0) specs.push({ title: 'More friends', ids: rest })
  return specs.map((spec) => ({
    title: spec.title,
    friends: spec.ids.map((member) => friend(member as FriendId)),
  }))
}

function build(): Pack[] {
  const packs: Pack[] = []
  for (const habitat of HABITATS) {
    const ids = (
      habitat.id === 'farm'
        ? FARM_FIRST
        : habitat.animals.filter((id) => READY.has(id)).map((id) => id as FriendId)
    ) as readonly FriendId[]
    if (ids.length >= MIN_FRIENDS) {
      const groups = groupFriends(habitat.id, ids)
      packs.push({
        id: habitat.id,
        title: habitat.title,
        friends: groups.flatMap((group) => group.friends),
        groups,
      })
    }
  }
  return packs
}

/** The places a grown-up or child can visit, in the catalogue's order. */
export const PACKS: readonly Pack[] = build()
export const DEFAULT_PACK: HabitatId = 'farm'
export const PACK_IDS: readonly HabitatId[] = PACKS.map((pack) => pack.id)

export function isPackId(value: unknown): value is HabitatId {
  return typeof value === 'string' && (PACK_IDS as readonly string[]).includes(value)
}
export function findPack(id: HabitatId): Pack {
  return PACKS.find((pack) => pack.id === id) ?? PACKS[0]
}
export function nextPack(id: HabitatId): Pack {
  const index = PACKS.findIndex((pack) => pack.id === id)
  return PACKS[(index + 1) % PACKS.length]
}
