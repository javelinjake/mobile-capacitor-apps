import type { Won } from '../rules/types'
import numbers from './numbers.json'

/** Something you can win. Everything that can come of a go but nothing at all. */
export type PrizeKind = Exclude<Won, 'nothing'>

/**
 * Everything about the two games on the pier that a designer might change. Times are in thousandths of a second, and
 * chances are out of 100.
 *
 * Hook a duck: `under` is how many of the ducks have each prize underneath, and `insteadOf` is what those are when there is
 * nowhere for that prize to go. They take `roundTakes` to go once round. The hook takes `hookTakes` to get down to the
 * water and waits in it for `hookWaits`, and a ring that comes within `reach` of it, as a share of once round, is hooked.
 * There is a small sound when a duck still has `soundsAt` of once round to go.
 *
 * The claw: it stops at `across` places along and `back` places back. What is in the case lies on some of the `spots`, and
 * the bear always has his own. It can close on something from `reach` places to either side of the middle of it. `holds`
 * is how often each sort of finger keeps hold, less what the thing `slips`, less `edgeSlips` from anywhere but the middle.
 *
 * A finish comes off the pier on a small spool, of `finishPrints`. A card is for a few of something, and pays
 * `cardPaysMore` out of 100 over the odds.
 */
export const HOOK_A_DUCK = numbers.hookADuck as Omit<typeof numbers.hookADuck, 'under' | 'insteadOf'> & { under: Record<PrizeKind, number>, insteadOf: PrizeKind[] }
export const CLAW = numbers.claw as Omit<typeof numbers.claw, 'spots' | 'bear' | 'slips'> & { spots: [across: number, back: number][], bear: [across: number, back: number], slips: Record<PrizeKind, number> }
export const PRIZES = numbers.prizes
