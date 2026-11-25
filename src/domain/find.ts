import { ANIMALS, type AnimalId } from './rules'

/** Find the animal: an optional, untimed listening game. Nothing is scored and
 * nothing is wrong; a mistaken tap just lets the child meet another friend. */
export const ROUND_COUNT = 5
export const CHOICE_COUNTS = [2, 3, 6] as const
export type ChoiceCount = (typeof CHOICE_COUNTS)[number]
export const DEFAULT_CHOICE_COUNT: ChoiceCount = 3

export type Round = { target: AnimalId; choices: AnimalId[] }

/** A new array in random order (Fisher-Yates); `rng` returns [0, 1). */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(rng() * (index + 1))
    ;[result[index], result[swap]] = [result[swap], result[index]]
  }
  return result
}

/** The next round. The mystery animal is one not heard yet this session (once
 * all six have been, any can come again), shown among other animals in a
 * shuffled order so its place on screen is never a clue. */
export function pickRound(
  rng: () => number,
  heard: readonly AnimalId[],
  choiceCount: ChoiceCount,
): Round {
  const fresh = ANIMALS.filter((animal) => !heard.includes(animal))
  const pool = fresh.length > 0 ? fresh : ANIMALS
  const target = pool[Math.floor(rng() * pool.length)]
  const others = shuffle(
    ANIMALS.filter((animal) => animal !== target),
    rng,
  ).slice(0, choiceCount - 1)
  return { target, choices: shuffle([target, ...others], rng) }
}
