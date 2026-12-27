import type { BenchResult, Block, Part } from '../rules/types'
import type { Laid } from './grid'
import type { BenchSkill } from './types'
import { plateSize } from '../rules/printers'
import { fitsAt, isSameWay, markTaken, roomFor, rowsTaken, tallest, turned, waysRound } from './grid'
import { turnedTo } from './landing'

/**
 * Filling the plate. Some things come as several pieces, and all of them go on one plate. A plate takes as long as its
 * tallest block, so the quick way is to get every one of them lying down, and that takes some turning.
 */

/** A piece, beside the plate until it has somewhere to be. It keeps the way it has been turned wherever it is. */
export interface PlatePiece {
  /** As it came. */
  block: Block
  now: Block
  at: { x: number, y: number } | null
}

export interface PlateState {
  /** Squares along each side. */
  size: number
  pieces: PlatePiece[]
  isSettled: boolean
}

export type PlateMove
  = | { do: 'put', piece: number, x: number, y: number }
    | { do: 'turn', piece: number }
    /** Back beside the plate. */
    | { do: 'lift', piece: number }
    /** "Fill it for me". */
    | { do: 'fill' }
    /** Print it like this. */
    | { do: 'settle' }

/** What is on the plate. */
export const laidOf = ({ pieces }: PlateState): Laid[] => pieces.flatMap(({ at, now }) => at ? [{ ...at, block: now }] : [])

export const isAllOn = ({ pieces }: PlateState): boolean => pieces.every(({ at }) => at !== null)

/** The height everything could be got down to, if there is room: that of the thickest of them, lying down. */
export const lowest = (blocks: readonly Block[]): number => Math.max(...blocks.map(block => Math.min(...block)))

/**
 * Village minutes for a print that is a plate of pieces. What it says it takes is for a plate with all of them lying down,
 * and every square it stands higher than that is as much again of what one square takes.
 */
export function minutesStanding(minutes: number, { plate }: Pick<Part, 'plate'>, tall: number | undefined): number {
  return plate && tall ? Math.ceil(minutes * tall / lowest(plate)) : minutes
}

/**
 * The lazy way: each piece as it comes, in the first room there is, and stood up when there is none for it lying down.
 * Null when that leaves one of them out.
 */
export function filled(size: number, blocks: readonly Block[], already: readonly Laid[] = []): Laid[] | null {
  const rows = rowsTaken(size, already)
  const laid: Laid[] = []
  for (const block of blocks) {
    const standing = waysRound(block).filter(way => way[2] > block[2]).sort((a, b) => a[2] - b[2])
    const way = [block, ...standing].find(candidate => roomFor(rows, candidate))
    if (!way)
      return null
    const one = { ...roomFor(rows, way)!, block: way }
    markTaken(rows, one)
    laid.push(one)
  }
  return laid
}

/** A way to get every one of them lying as low as it goes, or null when there is none. For a hint, and for `check`. */
export function bestWay(size: number, blocks: readonly Block[]): Laid[] | null {
  const low = lowest(blocks)
  const go = (laid: Laid[]): Laid[] | null => {
    const block = blocks[laid.length]
    if (!block)
      return laid
    for (const way of waysRound(block).filter(([, , up]) => up <= low)) {
      for (let y = 0; y + way[1] <= size; y++) {
        for (let x = 0; x + way[0] <= size; x++) {
          const one = { x, y, block: way }
          const rest = fitsAt(size, laid, one) ? go([...laid, one]) : null
          if (rest)
            return rest
        }
      }
    }
    return null
  }
  return go([])
}

/** Everything on, as low as it goes: what somebody who is good at this ends up with. The same state when there is no such way. */
export function laidWell(state: PlateState): PlateState {
  const best = bestWay(state.size, state.pieces.map(({ block }) => block))
  return best ? { ...state, pieces: state.pieces.map((piece, index) => ({ ...piece, now: best[index]!.block, at: { x: best[index]!.x, y: best[index]!.y } })) } : state
}

/** As good as it gets is neat. Anything else prints just as well and takes longer. */
export function howItFilled(state: PlateState): BenchResult {
  return tallest(laidOf(state)) <= lowest(state.pieces.map(({ block }) => block)) ? 'neat' : 'fine'
}

const others = ({ pieces }: PlateState, piece: number): Laid[] => pieces.flatMap(({ at, now }, index) => at && index !== piece ? [{ ...at, block: now }] : [])

function change(state: PlateState, piece: number, to: Partial<PlatePiece>): PlateState {
  return { ...state, pieces: state.pieces.map((one, index) => index === piece ? { ...one, ...to } : one) }
}

function put(state: PlateState, piece: number, x: number, y: number): PlateState {
  const one = state.pieces[piece]
  const isThere = one?.at?.x === x && one.at.y === y
  return !one || isThere || !fitsAt(state.size, others(state, piece), { x, y, block: one.now }) ? state : change(state, piece, { at: { x, y } })
}

/**
 * It turns where it is, or in the nearest room to that when something is in the way. With none near by it is beside the
 * plate again, turned.
 */
function turn(state: PlateState, piece: number): PlateState {
  const one = state.pieces[piece]
  if (!one)
    return state
  const now = turned(one.block, one.now)
  if (isSameWay(now, one.now))
    return state
  return change(state, piece, { now, at: one.at && turnedTo(state.size, others(state, piece), now, one.at) })
}

/** Round what is on there already. If that leaves no room for the rest, the plate is cleared and they all go on afresh. */
function fill(state: PlateState): PlateState {
  if (isAllOn(state))
    return state
  const beside = state.pieces.filter(({ at }) => !at)
  const rest = filled(state.size, beside.map(({ block }) => block), laidOf(state))
  const laid = rest ?? filled(state.size, state.pieces.map(({ block }) => block))
  if (!laid)
    return state
  const waiting = [...laid]
  return {
    ...state,
    pieces: state.pieces.map((one) => {
      if (rest && one.at)
        return one
      const { x, y, block } = waiting.shift()!
      return { ...one, now: block, at: { x, y } }
    }),
  }
}

export const plateSkill: BenchSkill<PlateState, PlateMove> = {
  id: 'plate',

  begin: ({ village, save, part }) => {
    if (!part.plate)
      throw new Error(`Nobody has said what pieces ${part.id} comes in`)
    return { size: plateSize(village, save, part.big ? 'large' : 'small'), pieces: part.plate.map(block => ({ block, now: block, at: null })), isSettled: false }
  },

  move: (state, move) => {
    if (state.isSettled)
      return state
    switch (move.do) {
      case 'put': return put(state, move.piece, move.x, move.y)
      case 'turn': return turn(state, move.piece)
      case 'lift': return state.pieces[move.piece]?.at ? change(state, move.piece, { at: null }) : state
      case 'fill': return fill(state)
      case 'settle': return isAllOn(state) ? { ...state, isSettled: true } : state
    }
  },

  result: state => state.isSettled ? howItFilled(state) : null,
}
