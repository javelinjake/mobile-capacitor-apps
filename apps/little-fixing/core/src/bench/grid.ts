import type { Block } from '../rules/types'

/**
 * A printer's plate is a grid of squares, and everything on it is a block. This is all there is to know about where a block
 * can go: not over another one, and not off the edge, whichever of the six ways round it is.
 */

/** Where the near left corner of a block is, and how it has been turned: across, along and up. */
export interface Laid {
  x: number
  y: number
  block: Block
}

export const isSameWay = (one: Block, other: Block) => one.every((squares, side) => squares === other[side])

/** Every way round there is, the way it was handed to you first. Six, or fewer when two of its sides are the same. */
export function waysRound([across, along, up]: Block): Block[] {
  const all: Block[] = [[across, along, up], [along, across, up], [across, up, along], [up, across, along], [along, up, across], [up, along, across]]
  return all.filter((way, index) => all.findIndex(other => isSameWay(way, other)) === index)
}

/** The same block, whichever way round it is. */
export const isATurnOf = (block: Block, turned: Block): boolean => waysRound(block).some(way => isSameWay(way, turned))

/** One tap: the next way round, and after the last one the first again. */
export function turned(block: Block, now: Block): Block {
  const ways = waysRound(block)
  return ways[(ways.findIndex(way => isSameWay(way, now)) + 1) % ways.length]!
}

function isOver(one: Laid, other: Laid) {
  return one.x < other.x + other.block[0] && other.x < one.x + one.block[0]
    && one.y < other.y + other.block[1] && other.y < one.y + one.block[1]
}

/** It is all on the plate, on whole squares, and not over any of the others. */
export function fitsAt(size: number, others: readonly Laid[], laid: Laid): boolean {
  const { x, y, block: [across, along] } = laid
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x + across <= size && y + along <= size
    && !others.some(other => isOver(laid, other))
}

/** Nothing on this plate is over anything else, or off the edge. */
export function isLaidRight(size: number, laid: readonly Laid[]): boolean {
  return laid.every((one, index) => fitsAt(size, laid.slice(0, index), one))
}

/** The squares that are taken, a row of the plate to a number and a square to a bit, so that looking for room is quick. */
export type Rows = number[]

export const emptyRows = (size: number): Rows => Array.from({ length: size }, () => 0)

export function rowsTaken(size: number, laid: readonly Laid[]): Rows {
  const rows = emptyRows(size)
  laid.forEach(one => markTaken(rows, one))
  return rows
}

/** Marks a block's squares as taken, in place. */
export function markTaken(rows: Rows, { x, y, block: [across, along] }: Laid) {
  for (let row = y; row < y + along; row++)
    rows[row]! |= ((1 << across) - 1) << x
}

/** The first room for a block, looking along each row in turn from the back left corner, or null when there is none. */
export function roomFor(rows: Rows, [across, along]: Block): { x: number, y: number } | null {
  const size = rows.length
  const squares = (1 << across) - 1
  for (let y = 0; y + along <= size; y++) {
    let taken = 0
    for (let row = y; row < y + along; row++)
      taken |= rows[row]!
    for (let x = 0; x + across <= size; x++) {
      if ((taken & (squares << x)) === 0)
        return { x, y }
    }
  }
  return null
}

/** The height of a plate, which is what it takes its time from. Nothing on it is no height at all. */
export const tallest = (laid: readonly Pick<Laid, 'block'>[]): number => laid.reduce((most, { block: [, , up] }) => Math.max(most, up), 0)

/** Squares with nothing on them. */
export const squaresLeft = (size: number, laid: readonly Pick<Laid, 'block'>[]): number => laid.reduce((left, { block: [across, along] }) => left - across * along, size * size)
