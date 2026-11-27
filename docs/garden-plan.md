# Garden rebuild plan (like Animal Discovery)

Status: first build done on 28 November 2026: the five places of six pictures each (30 pictures and spoken names; Veg patch and Trees one group of six, the others 4 + 2), and the One, Together (default) and Plant views. More pictures per place (second groups of six) and Grow are still planned.

## Goal

Rebuild the Garden world the way Animal Discovery works: real bold-outline pictures with spoken names, places in the existing tools tray, small named groups, and the same three kinds of view. Ages 2-5.

## Views (one toolbar button opens the tray, as in Animals)

- **One**: one garden thing at a time; tap to hear its name.
- **Together** (default): one named group of up to six per screen, one Next button, dots. Nothing scrolls.
- **Plant**: today's tap-anywhere garden, kept as a view. Each tap plants a picture from the current place and says its name. Stays inside the existing plant limit.
- Later, optional: **Grow** (seed, sprout, bud, flower) for older children. Not in the first build.

## Places (first set, each split into groups of six or fewer)

Flowers (rose, daisy, tulip, sunflower, lavender...), Veg patch (carrot, pea, tomato, pumpkin, potato...), Fruit (strawberry, apple, pear, cherry, grape...), Trees (oak, pine, apple tree, palm, willow...), Garden things (watering can, spade, wheelbarrow, seed packet, pot...). Names are a first guess; trim or change with the owner.

## Method (reuse the Animals pipeline)

- Pictures: ChatGPT sheets of up to six, transparent, bold dark outline, cut with `artifacts/illustration-samples/cut-tier1.mjs` and `finish-tier1.mjs`, saved as 560x500 WebP.
- Names: Kokoro `af_bella` through `scripts/build-friend-names.py` (extend it to read the garden list).
- Code: a garden catalogue and packs file beside `src/worlds/animal-packs.ts`; tray icons; extend `src/worlds/garden.tsx`. Keep world wiring extensible (see memory `future-worlds-and-tools`).
- Greetings suit things ("This is a rose"), as with Homes.

## Do not

Add child-facing clutter: no extra controls, scrolling, turn badges or games. Repo AGENTS.md rules apply (`src/components/ui`, typography roles, no native dialogs, pnpm only). Do not push without the owner asking.

## Done when

Pictures, name clips, places and groups in the app; tests updated (clip counts, tray places); lint, typecheck, vitest, build and Playwright pass; phone and landscape screenshot check; docs and NOTICE updated; committed.
