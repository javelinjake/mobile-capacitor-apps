import { longTableGame } from '@ld/little-fixing-core'

/** Where everything goes in the picture of the row, in art pixels. */

/** As tall as a ring is thick, near enough: one of them has to be easy to see. */
export const RING = 3
/** The legs of the shortest a table could be, and how much of whoever is behind it shows: enough to see their face over a pie. */
const [LEGS, HEADS] = [21, 22]
/** The most of the quay there is any need to see under the low end. */
const QUAY = 13
/** The fall of the quay, the rings under it, and the flags over it, all fitted in at the smallest. */
const LEAST = 100

export interface RowPlan {
  width: number
  height: number
  /** How wide each table is, and where the first one starts. */
  each: number
  left: number
  /** The height every top would be at if it were all level. */
  level: number
  middleOf: (table: number) => number
  /** Where the ground is under any point along the row. */
  groundAt: (x: number) => number
  /** Where a top is, from how many rings it is above level. */
  topAt: (rings: number) => number
  /** Where the tops of their heads are. */
  heads: number
}

export function planRow(width: number, height: number, falls: readonly number[]): RowPlan {
  const count = falls.length
  const each = Math.min(28, Math.floor((width - 4) / count))
  const left = Math.floor((width - each * count) / 2)
  const [first, last] = [falls[0]!, falls.at(-1)!]
  const deepest = Math.max(first, last) * RING
  const level = height - QUAY - deepest - LEGS - Math.max(0, Math.floor((height - LEAST) * 0.42))
  const middleOf = (table: number) => left + Math.floor((table + 0.5) * each)
  return {
    width,
    height,
    each,
    left,
    level,
    middleOf,
    groundAt: (x) => {
      const along = (x - middleOf(0)) / (middleOf(count - 1) - middleOf(0))
      return Math.round(level + LEGS + (first + (last - first) * along) * RING)
    },
    topAt: rings => Math.round(level - rings * RING),
    heads: level - HEADS,
  }
}

/** Which table a finger came down on, or null for the sky at either end. */
export function tableAt({ left, each }: RowPlan, x: number): number | null {
  const table = Math.floor((x - left) / each)
  return table >= 0 && table < longTableGame.TABLES_IN_A_ROW ? table : null
}

/** Half of the flat bit on each table, before the board goes off to the next one. */
const FLAT = 0.2

/** How high the cloth is anywhere along the row: flat on every table, and a board from each to the next. `tops` can be on the move. */
export function clothAt(plan: RowPlan, tops: readonly number[], along: number): number {
  const last = tops.length - 1
  const from = Math.max(0, Math.min(last, Math.floor(along)))
  const [here, next] = [tops[from]!, tops[Math.min(last, from + 1)]!]
  const between = Math.max(0, Math.min(1, (along - from - FLAT) / (1 - 2 * FLAT)))
  return Math.round(plan.level - (here + (next - here) * between) * RING)
}
