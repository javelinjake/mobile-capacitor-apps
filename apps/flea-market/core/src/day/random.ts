import { createRng } from '@ld/utils/random/rng'

/** What `createRng` counts up by each time it is used. */
const EACH_TIME = 0x6D2B79F5

/**
 * A day’s random numbers, carrying on after the first `drawn` of them. The generator is a counter with its digits well
 * mixed, so it can start anywhere without going through the ones before.
 */
export function randomFrom(seed: number, drawn: number): { next: () => number, drawn: () => number } {
  const rng = createRng(seed + Math.imul(drawn, EACH_TIME))
  let used = drawn
  return {
    next() {
      used++
      return rng.next()
    },
    drawn: () => used,
  }
}

/**
 * Puts a list in a random order. Sorting by a coin toss, as the playable did, is not the same on every phone: each
 * browser compares in its own order. This always takes the same numbers and gives the same order.
 */
export function shuffled<T>(items: readonly T[], next: () => number): T[] {
  const mixed = [...items]
  for (let last = mixed.length - 1; last > 0; last--) {
    const other = Math.floor(next() * (last + 1))
    const moved = mixed[last]!
    mixed[last] = mixed[other]!
    mixed[other] = moved
  }
  return mixed
}
