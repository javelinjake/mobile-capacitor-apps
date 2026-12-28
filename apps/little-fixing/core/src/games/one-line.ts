import type { Rng } from '@ld/utils/random/rng'

/**
 * One line: a patch of squares to cover without lifting off and without going over any of it twice, which is how the
 * printer does the bottom of everything it makes. The patch is drawn by somebody walking about on it, so there is always a way.
 */

export interface Square { x: number, y: number }
export interface Patch {
  size: number
  /** Everything there is to cover, in an order that does it. The first is where you begin. */
  way: readonly Square[]
}

export const isSame = (one: Square, other: Square): boolean => one.x === other.x && one.y === other.y
export const areSideBySide = (one: Square, other: Square): boolean => Math.abs(one.x - other.x) + Math.abs(one.y - other.y) === 1
const has = (all: readonly Square[], square: Square) => all.some(one => isSame(one, square))

const TRIES = 200

function wander(dice: Rng, size: number, cells: number): Square[] {
  const way: Square[] = [{ x: dice.int(0, size - 1), y: dice.int(0, size - 1) }]
  while (way.length < cells) {
    const { x, y } = way.at(-1)!
    const next = [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }].filter(square => square.x >= 0 && square.y >= 0 && square.x < size && square.y < size && !has(way, square))
    if (next.length === 0)
      break
    way.push(dice.pick(next))
  }
  return way
}

/** How many places there are to go wrong: squares that touch, and are not one after the other. */
const turnings = (way: readonly Square[]) => way.flatMap((one, index) => way.slice(index + 2).filter(other => areSideBySide(one, other))).length

/** A patch with this many squares in it, or as near as it came, and out of all the tries the one with the most ways to go. A plain corridor is nothing to work out. */
export function makePatch(dice: Rng, size: number, cells: number): Patch {
  let best: Square[] = []
  for (let go = 0; go < TRIES; go++) {
    const way = wander(dice, size, cells)
    if (way.length > best.length || (way.length === best.length && turnings(way) > turnings(best)))
      best = way
  }
  return { size, way: best }
}

export const isInPatch = ({ way }: Patch, square: Square): boolean => has(way, square)

/** The line, with this square pressed: on to it when it is the next one along, and back to it when you have been there. The very same line for anywhere else. */
export function drawTo(patch: Patch, line: readonly Square[], square: Square): readonly Square[] {
  const been = line.findIndex(one => isSame(one, square))
  if (been >= 0)
    return been === line.length - 1 ? line : line.slice(0, been + 1)
  return isInPatch(patch, square) && areSideBySide(line.at(-1)!, square) ? [...line, square] : line
}

export const isCovered = ({ way }: Patch, line: readonly Square[]): boolean => line.length === way.length
/** Nowhere left to go, and some of it still to do. */
export const isStuckOn = (patch: Patch, line: readonly Square[]): boolean => !isCovered(patch, line) && !patch.way.some(square => !has(line, square) && areSideBySide(line.at(-1)!, square))

/** One square of help: the next one along, when what you have drawn so far is the way it goes, and otherwise back to where it was last. */
export function helpAlong({ way }: Patch, line: readonly Square[]): readonly Square[] {
  const good = line.findIndex((square, index) => !isSame(square, way[index]!))
  const right = good < 0 ? line.length : good
  return way.slice(0, Math.min(way.length, right + 1))
}
