import type { Balance } from './config'
import type { DigState } from './state'
import { SITES } from './depth'
import { isThrough } from './power'
import { freshHole } from './state'

/** What filling this hole in would teach you. Nothing until it is deep enough to have learned from. */
export function knowHowFor(state: DigState, balance: Balance): number {
  const { from, first, grows, through } = balance.knowHow
  if (state.course < from)
    return 0
  return Math.floor(first * grows ** (state.course - from) * (isThrough(state, balance) ? through : 1))
}

export type RefillResult = { ok: true, state: DigState, learned: number } | { ok: false, reason: 'shallow' | 'changed' }

/**
 * Fills the hole in and starts another. The money, the crew and the kit go; what was learned, the shelf and the perks
 * stay. `expected` is the know-how the player was shown. Out of the other side, the next place to dig opens up.
 */
export function fillIn(state: DigState, balance: Balance, expected: number, site = state.site): RefillResult {
  const learned = knowHowFor(state, balance)
  if (learned === 0)
    return { ok: false, reason: 'shallow' }
  const through = state.through + (isThrough(state, balance) ? 1 : 0)
  if (learned < expected || !sitesOpen(through).includes(site))
    return { ok: false, reason: 'changed' }
  return {
    ok: true,
    learned,
    state: {
      ...state,
      ...freshHole(balance, state.perks),
      site,
      through,
      holes: state.holes + 1,
      knowHow: state.knowHow + learned,
      learned: state.learned + learned,
    },
  }
}

/** Places to dig, by index: the garden, and somewhere else once you have come out of the other side of it. */
export function sitesOpen(through: number): number[] {
  return SITES.map((_, index) => index).filter(index => index === 0 || through > 0)
}
