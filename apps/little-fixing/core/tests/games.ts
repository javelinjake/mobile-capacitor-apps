import type { Kind, Played, Summary } from '../src/simulate'
import { DAYS_IN_A_MONTH } from '../src/rules/calendar'
import { village } from '../src/rules/village'
import { playThrough, roughWalks, summarise } from '../src/simulate'

/** Whole games by robots, each played once in a spec however many of its tests look at it. The same player in the same village always plays the same game. */
const walk = roughWalks(village)
const games = new Map<Kind, Map<string, Played>>()

/** A game to look at, never to change: the next test is given the same one. */
export function gameOf(kind: Kind, seed: number, lastDay?: number): Played {
  const theirs = games.get(kind) ?? new Map<string, Played>()
  games.set(kind, theirs)
  const key = `${seed} to ${lastDay ?? 'the end of the year'}`
  const game = theirs.get(key) ?? playThrough(village, walk, kind, seed, lastDay)
  theirs.set(key, game)
  return game
}

/** What `simulate` says about somebody in this many villages. */
export function summaryOf(kind: Kind, howMany: number, lastDay?: number): Summary {
  return summarise(village, kind, Array.from({ length: howMany }, (_, seed) => gameOf(kind, seed + 1, lastDay)))
}

/** The minutes that May takes them. It is over once they are up on the first of June, so nobody plays any further than that day. */
export const mayOf = (kind: Kind, howMany: number): number => summaryOf(kind, howMany, DAYS_IN_A_MONTH + 1).may
