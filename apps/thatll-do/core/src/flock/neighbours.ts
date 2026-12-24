import type { Field, Flock } from './types'
import { FLOCK } from './numbers'

/**
 * The squares the field is cut into, each holding a chain of the sheep in it. A sheep then checks its own square and the
 * eight round it, not every other sheep.
 */
export interface Squares {
  columns: number
  rows: number
  /** The first sheep in each square, or -1. */
  first: Int32Array
  /** For each sheep, the next one in its square, or -1. */
  next: Int32Array
}

const kept = new WeakMap<Flock, Squares>()

function squaresFor(flock: Flock, field: Field): Squares {
  const columns = Math.ceil(field.width / FLOCK.near)
  const rows = Math.ceil(field.height / FLOCK.near)
  const before = kept.get(flock)
  if (before && before.columns === columns && before.rows === rows)
    return before
  const squares = { columns, rows, first: new Int32Array(columns * rows), next: new Int32Array(flock.count) }
  kept.set(flock, squares)
  return squares
}

export function columnOf(squares: Squares, x: number): number {
  return Math.min(squares.columns - 1, Math.max(0, Math.floor(x / FLOCK.near)))
}

export function rowOf(squares: Squares, y: number): number {
  return Math.min(squares.rows - 1, Math.max(0, Math.floor(y / FLOCK.near)))
}

/** Puts every sheep in its square. The squares belong to the flock and are used again on the next step. */
export function sortIntoSquares(flock: Flock, field: Field): Squares {
  const squares = squaresFor(flock, field)
  const { columns, first, next } = squares
  first.fill(-1)
  for (let i = 0; i < flock.count; i++) {
    const square = rowOf(squares, flock.y[i]) * columns + columnOf(squares, flock.x[i])
    next[i] = first[square]
    first[square] = i
  }
  return squares
}
