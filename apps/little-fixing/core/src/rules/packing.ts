import type { Rng } from '@ld/utils/random/rng'
import type { Laid, Rows } from '../bench/grid'
import type { Block } from './types'
import { emptyRows, markTaken, roomFor, rowsTaken, tallest, waysRound } from '../bench/grid'
import { PLATE } from '../bench/numbers'

/**
 * Two ways to pack a box. The lazy way is what "Fill it for me" does. The good way is what a box is measured against:
 * nobody has to find it, and whoever does as well as that has packed it neatly.
 */

/** Anything with a block, whatever else is known about it. */
interface Thing { block: Block }
/** The same thing, somewhere on a plate and perhaps turned over. */
export type Placed<T extends Thing> = T & Laid

/** What a set of plates comes to, in squares of height. All the time they take, one after another, is this many times three hours. */
export const totalHeight = (plates: readonly (readonly Thing[])[]): number => plates.reduce((sum, plate) => sum + tallest(plate), 0)

/**
 * The lazy way: each thing as it comes and the way it comes, in the first room on the plate, and a new plate when there is
 * none. `begun` are plates with something on already. The last of them is filled up first.
 */
export function packLazily<T extends Thing>(size: number, things: readonly T[], begun: readonly (readonly Placed<T>[])[] = []): Placed<T>[][] {
  const plates = begun.map(plate => [...plate])
  let rows: Rows = rowsTaken(size, plates.at(-1) ?? [])
  for (const thing of things) {
    let at = plates.length > 0 ? roomFor(rows, thing.block) : null
    if (!at) {
      rows = emptyRows(size)
      plates.push([])
      at = roomFor(rows, thing.block)
    }
    if (!at)
      throw new Error(`Nothing ${thing.block.join(' by ')} goes on a plate ${size} across`)
    const placed = { ...thing, ...at }
    markTaken(rows, placed)
    plates.at(-1)!.push(placed)
  }
  return plates
}

/** Every way round of a block that is no higher than each height worth trying, or as low as it goes when none is. */
function waysByHeight(block: Block): Block[][] {
  const ways = waysRound(block)
  const lowest = Math.min(...block)
  return Array.from({ length: PLATE.tallestTried }, (_, index) => ways.filter(([, , up]) => up <= Math.max(index + 1, lowest)))
}

/**
 * A good way: the best of a few hundred goes at it, each with the things in another order and turned over at random, and
 * nothing in it higher than a height that is picked first. It is never worse than the lazy way. The same dice always find
 * the same one.
 */
export function packWell<T extends Thing>(size: number, things: readonly T[], dice: Rng): Placed<T>[][] {
  let best = packLazily(size, things)
  let least = totalHeight(best)
  // No plate is lower than its thickest thing, so there is no beating that.
  const lowest = Math.max(0, ...things.map(({ block }) => Math.min(...block)))
  const ways = things.map(({ block }) => waysByHeight(block))
  for (let go = 0; go < PLATE.goodTries && least > lowest; go++) {
    const height = dice.int(0, PLATE.tallestTried - 1)
    const found = goAtIt(size, dice.shuffle(things.map((_, index) => index)), index => dice.pick(ways[index]![height]!), least)
    if (!found)
      continue
    best = found.map(plate => plate.map(({ index, ...laid }) => ({ ...things[index]!, ...laid })))
    least = totalHeight(best)
  }
  return best
}

/** One go. Null as soon as it is no better than the best so far. */
function goAtIt(size: number, order: number[], turn: (index: number) => Block, least: number): (Laid & { index: number })[][] | null {
  const plates: (Laid & { index: number })[][] = [[]]
  let rows = emptyRows(size)
  let before = 0
  let height = 0
  for (const index of order) {
    const block = turn(index)
    let at = roomFor(rows, block)
    if (!at) {
      before += height
      height = 0
      rows = emptyRows(size)
      plates.push([])
      at = { x: 0, y: 0 }
    }
    height = Math.max(height, block[2])
    if (before + height >= least)
      return null
    const laid = { ...at, block }
    markTaken(rows, laid)
    plates.at(-1)!.push({ ...laid, index })
  }
  return plates
}
