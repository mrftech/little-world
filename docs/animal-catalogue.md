# Animal catalogue

Status: **All three tiers and the baby animals are in the app** (143 pictures with spoken names: the 123 animals in nine places, 11 babies in a tenth place called Babies, plus 9 homes (nest, burrow, den, cave, beehive, anthill, birdhouse, aquarium, cage) in an eleventh place called Homes, which are introduced ("This is a nest") rather than greeted; none has an animal sound, only its name). Animal sounds and the remaining learning layers (which animal lives where, groups, parts) are still planned; the young animals now have pictures and a place, but no parent pairing yet. The data lives in `src/domain/animal-catalogue.ts` (kept consistent by `src/domain/animal-catalogue.test.ts`); the animals that are actually in the app are listed in `src/domain/friends.ts`, and `src/worlds/animal-packs.ts` builds each place from the two.

The catalogue was organised on 25 November 2026 from the project owner's draft vocabulary list. `artifacts/catalogue-build.py` (git-ignored working script) regenerates the TypeScript file from that list.

## What was done with the draft

- The draft had 210 entries across ten animal sections, many repeated (a duck is a bird, a pet and a farm animal). After merging duplicates there are **123 distinct animals**: 62 mammals, 25 invertebrates, 22 birds, 7 reptiles, 4 fish, 3 amphibians.
- `ram` is folded into `sheep` (a ram is a male sheep). `baby` is dropped: it is a person, not an animal.
- The Young Animals words (calf, chick, cub, fawn, foal, kid, kitten, lamb, piglet, pup, puppy, tadpole) are not animals of their own. They become a pairing layer (below), so a kitten is not a second cat in the list.
- `rat`, `gerbil` and `goldfish` appeared only in one list each and were placed with the pets.
- The Animal Parts, Animal Homes and Animal Groups sections are kept as small learning layers, not animals.

## Habitat packs

A child sees one calm place at a time, never 123 animals. Each pack is 10 to 22 animals; an animal can appear in several (a duck is on the farm, with the pets and with the birds). The existing views (one at a time, meadow, Watch, Find) would apply to the pack the grown-up chose.

| Pack               | Animals |
| ------------------ | ------- |
| Farm               | 10      |
| Pets               | 17      |
| Safari             | 13      |
| Forest             | 18      |
| Jungle and beyond  | 14      |
| Birds              | 22      |
| Sea                | 18      |
| Bugs               | 17      |
| Reptiles and frogs | 10      |

## Tiers: what to illustrate first

- **Tier 1 (43):** very familiar, easy to recognise at a glance. Pictures first.
- **Tier 2 (49):** familiar but less common.
- **Tier 3 (31):** rarer or harder to draw plainly (aardvark, barnacle, sea anemone). Last, or never.

The order is a design judgement: familiar animals first, and small packs, because the earlier clutter research (one object at a time helped word learning) favours a calm screen. The tier lists are my sorting of the draft, not tested with children, so adjust them freely.

## Sounds

No animal makes a sound in the app for now: each says its spoken name only, from Kokoro `af_bella`. Real animal recordings were removed from the plan for this version and will be planned later, so the catalogue no longer records which animals have a call.

## Later learning layers

These reuse the same pictures and need no new animals:

- **Young and parent:** twelve young animals pair with their parents (lamb with sheep, cub with lion, tadpole with frog).
- **Homes:** nine places (nest, burrow, den, hive, aquarium and others) for a "who lives here?" game.
- **Groups:** five group words (flock, herd, pack, school, swarm).
- **Parts:** sixteen parts (beak, fin, hoof, wing and others). Any "look closer" feature must avoid hotspots that distract, which the research warns about, so this layer is last and optional.

## Rollout and budget

1. **Phase 1: pictures first.** Make the Tier 1 illustrations with ChatGPT (see the sheet plan below). Sounds wait; names can follow from Kokoro in one batch.
2. **Phase 2:** the habitat chooser and per-pack views, once enough pictures exist for a pack.
3. **Phase 3:** the Tier 2 pictures, then the pairing layers, then Tier 3 only if wanted.

All 123 are about 5.5 MB offline, under the 8 MiB limit. Pictures would be made in the existing hybrid style, using the current sheet as the reference, roughly 25 image sheets in total.

## Open decisions

- Whether the habitat chooser sits inside the Animals world (recommended) or as separate worlds on the welcome screen.
- Which phase to start on.

## Picture sheet plan (ChatGPT)

Pictures are made as before: one ChatGPT image sheet per batch, in the chosen hybrid style (bold dark outline, natural proportions, gentle closed-mouth face), using the existing hybrid sheet as the style reference. ChatGPT can return a transparent background, so each sheet asks for transparency and the cut-out step only has to check edges.

**Assumed batch size: 6 animals per sheet** (a 3 by 2 grid, the size already proven). More per sheet means smaller animals and weaker detail, so 6 is the ceiling; sheets with a mix of very different sizes use 5 so a mouse is not drawn next to an elephant at the same scale. Each animal is cut out to the same 560 by 500 transparent WebP with its feet on a shared baseline.

The six current animals (cow, sheep, pig, horse, duck, dog) are already done, so Tier 1 needs **37 new pictures in 7 sheets**:

| Sheet             | Animals                                             |
| ----------------- | --------------------------------------------------- |
| 1 Farm and pets   | Cat, Goat, Donkey, Chicken, Rabbit, Mouse           |
| 2 Big safari      | Elephant, Giraffe, Zebra, Hippopotamus, Lion, Tiger |
| 3 Wild mammals    | Bear, Wolf, Fox, Deer, Panda, Kangaroo              |
| 4 Hills and trees | Camel, Monkey, Owl, Parrot, Penguin                 |
| 5 Sea             | Dolphin, Whale, Shark, Fish, Crab, Turtle           |
| 6 Garden bugs     | Bee, Butterfly, Ladybug, Snail, Spider              |
| 7 Small friends   | Squirrel, Frog, Snake                               |

Tier 2 took eight more sheets and Tier 3 six, so the whole set came from twenty-one sheets after the first (one animal per sheet slot, 123 pictures in all). Check every sheet by eye at phone size before cutting it up, and regenerate any animal that is not recognisable.
