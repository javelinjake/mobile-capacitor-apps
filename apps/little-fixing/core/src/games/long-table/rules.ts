import type { Save } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import numbers from './numbers.json'

/**
 * The Long Table: eight tables in a row down a quay that slopes, with boards across them. No two are the same height. You
 * have twelve rings to put under the legs, and it is level when every top is as high as the one that stands highest by itself.
 */

export type TableId = 'kitchen' | 'cafe' | 'desk' | 'potting' | 'vice' | 'barrel' | 'crates' | 'card' | 'trestle' | 'sewing' | 'ironing' | 'school'

export const RINGS = numbers.rings
export const MOST_UNDER_ONE = numbers.mostUnderOne
export const TABLES_IN_A_ROW = numbers.hands[0]!.length

export interface TableRow {
  /** Left to right, from Mags and her jug to Kit. */
  tables: TableId[]
  /** How many rings each one is below the highest: what it needs under it. */
  needs: number[]
  /** How far down the quay has fallen under each, in rings. The left end is the high one, or the right. */
  falls: number[]
  /** Kit says the gravy stops at this one. */
  bet: number
}

/** How many rings there are under each table. */
export type RingsUnder = readonly number[]

export const NO_RINGS: RingsUnder = numbers.hands[0]!.map(() => 0)

const steps = (needs: readonly number[]) => needs.filter((need, index) => index > 0 && need !== needs[index - 1]).length

/** How tall a table is by itself, in rings, from the ground it stands on. Nought is where the legs of the shortest could end. */
export const heightOf = ({ needs, falls }: TableRow, at: number): number => falls[at]! - needs[at]!

/**
 * This year’s row. Everybody’s table comes in a different order, some stay at home, and the rings it takes are dealt out
 * another way: so that it goes up and down as much as it can, and no two tables are the same height.
 */
export function longTableFor(save: Pick<Save, 'seed' | 'day'>): TableRow {
  const dice = bigDayDice(save, 'long-table', 'row')
  const hand = dice.pick(numbers.hands)
  const last = hand.length - 1
  const isDownhill = dice.int(0, 1) === 1
  const falls = hand.map((_, index) => numbers.quayFalls * (isDownhill ? index : last - index) / last)
  const tables = dice.shuffle(numbers.tables as TableId[]).slice(0, hand.length)
  const bet = dice.int(numbers.betFrom, numbers.betTo) - 1
  const isMixed = (needs: number[]) => new Set(needs.map((_, index) => heightOf({ tables, needs, falls, bet }, index).toFixed(2))).size === needs.length
  const orders = Array.from({ length: numbers.shuffles }, () => dice.shuffle(hand)).filter(isMixed)
  const needs = orders.reduce((best, order) => steps(order) > steps(best) ? order : best)
  return { tables, needs, falls, bet }
}

export const ringsLeft = (rings: RingsUnder): number => RINGS - rings.reduce((sum, count) => sum + count, 0)

/** One more ring under a table. The very same rings when there are none left, or no more will go under it. */
export function addRing(rings: RingsUnder, at: number): RingsUnder {
  return ringsLeft(rings) > 0 && rings[at]! < MOST_UNDER_ONE ? rings.with(at, rings[at]! + 1) : rings
}

export function takeRing(rings: RingsUnder, at: number): RingsUnder {
  return rings[at]! > 0 ? rings.with(at, rings[at]! - 1) : rings
}

/** What is under each, as a word to keep half way through: `01200340`. */
export const asBookmark = (rings: RingsUnder): string => rings.join('')

/** And read back. Anything that could not have been these twelve rings is none of them put out yet. */
export function fromBookmark(bookmark = ''): RingsUnder {
  const rings = [...bookmark].map(Number)
  const isPossible = rings.length === TABLES_IN_A_ROW && rings.every(count => count <= MOST_UNDER_ONE) && ringsLeft(rings) >= 0
  return isPossible ? rings : NO_RINGS
}

/** How high each top is now, in rings, from the one that stands highest by itself: 0 all along is level. */
export const topsOf = ({ needs }: TableRow, rings: RingsUnder): number[] => needs.map((need, index) => rings[index]! - need)

export const isLevel = (tops: readonly number[]): boolean => tops.every(top => top === tops[0])

/** Where the jug stops when Mags sends it down from the left, and whether it went off the end. */
export interface Poured {
  at: number
  isOver: boolean
}

/**
 * It goes along anything level and down anything that slopes, and stops at the first table with a climb after it. If it was
 * ever going downhill and there is no climb, it does not stop at the last table either.
 */
export function pour(tops: readonly number[]): Poured {
  const last = tops.length - 1
  const climb = tops.findIndex((top, index) => index < last && tops[index + 1]! > top)
  return climb >= 0 ? { at: climb, isOver: false } : { at: last, isOver: !isLevel(tops) }
}

/** What each neighbour is like from here: for somebody who cannot see the row, and for the words under it. */
export function besideIt(tops: readonly number[], at: number): { left: 'higher' | 'lower' | 'level' | null, right: 'higher' | 'lower' | 'level' | null } {
  const than = (other: number | undefined) => other === undefined ? null : other > tops[at]! ? 'higher' : other < tops[at]! ? 'lower' : 'level'
  return { left: than(tops[at - 1]), right: than(tops[at + 1]) }
}
