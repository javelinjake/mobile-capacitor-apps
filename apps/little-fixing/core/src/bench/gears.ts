import type { Board, Cog, Peg } from './boards'
import type { BenchSkill } from './types'
import { boards } from './boards'

/**
 * Things that move. One gear turns and one ought to, and you fill the pegs between them. Two gears mesh when they just
 * touch, and then they turn opposite ways.
 */

export type Clock = 'clockwise' | 'anticlockwise'
/** What becomes of the thing it is all for when you turn it. */
export type Goes = 'right' | 'backwards' | 'still'

export interface Turning {
  /** Every gear that goes round, in the order the turning reaches it, the first and the last among them. `after` is how many gears came before. */
  going: { gear: Cog, way: Clock, after: number }[]
  /** Pushed both ways at once by two of the others, so nothing goes round. It is the one that shakes. */
  stuck: Cog | null
  goes: Goes
}

export interface GearsState {
  board: Board
  /** What you have put on the pegs. The first gear and the last are the board’s own. */
  on: Cog[]
  /** What happened when you turned it. Nothing once a gear has moved. */
  turned: Turning | null
  /** You asked to be shown one, so it will be fine and not neat. */
  wasShown: boolean
  isDone: boolean
}

export type GearsMove
  /** From the tray to a peg. What was there goes back in the tray. */
  = | { kind: 'put', peg: Peg, size: number }
    | { kind: 'take', peg: Peg }
    /** "Turn it", as often as you like. */
    | { kind: 'turn' }
    /** "Show me one". */
    | { kind: 'show' }
    /** It goes round, and that will do. */
    | { kind: 'done' }
    /** "The usual way", for somebody who knows how. */
    | { kind: 'usual' }

/** The first gear always goes the same way as the clock. */
const FIRST: Clock = 'clockwise'
const otherWay = (clock: Clock): Clock => clock === 'clockwise' ? 'anticlockwise' : 'clockwise'

export const isAt = (one: Peg, other: Peg): boolean => one.across === other.across && one.down === other.down
export const isSameCog = (one: Cog, other: Cog): boolean => isAt(one, other) && one.size === other.size

/** The room between two sets of teeth, squared, so it is whole numbers all the way: nothing when they just touch, and less when they would not both go on. */
export function roomBetween(one: Cog, other: Cog): number {
  return (one.across - other.across) ** 2 + (one.down - other.down) ** 2 - (one.size + other.size) ** 2
}
export const mesh = (one: Cog, other: Cog): boolean => roomBetween(one, other) === 0

/** Which way the last gear ought to go. */
export function rightWay({ way }: Pick<Board, 'way'>): Clock {
  return way === 'same' ? FIRST : otherWay(FIRST)
}

/** Turns the first gear and follows it from tooth to tooth. It stops at the first one that is pushed both ways. */
export function turnIt(board: Board, on: readonly Cog[]): Turning {
  const all = [board.turns, ...on, board.must]
  const going: Turning['going'] = [{ gear: board.turns, way: FIRST, after: 0 }]
  // The list grows as it is read, so each gear passes the turning on once.
  for (const { gear, way, after } of going) {
    for (const next of all.filter(other => other !== gear && mesh(gear, other))) {
      const already = going.find(one => one.gear === next)
      if (already?.way === way)
        return { going: going.filter(one => one !== already), stuck: next, goes: 'still' }
      if (!already)
        going.push({ gear: next, way: otherWay(way), after: after + 1 })
    }
  }
  const last = going.find(({ gear }) => gear === board.must)
  return { going, stuck: null, goes: last ? (last.way === rightWay(board) ? 'right' : 'backwards') : 'still' }
}

/** The sizes still in the tray, smallest first. */
export function inTheTray({ board, on }: Pick<GearsState, 'board' | 'on'>): number[] {
  return on.reduce((left, { size }) => {
    const index = left.indexOf(size)
    return left.filter((_, position) => position !== index)
  }, board.tray)
}

/** The gear that is too close for this one to go on, so that a page can point at it. Nothing when there is room. */
export function inTheWay({ board, on }: Pick<GearsState, 'board' | 'on'>, gear: Cog): Cog | null {
  return [board.turns, board.must, ...on].find(other => !(isAt(other, gear) && on.includes(other)) && roomBetween(other, gear) < 0) ?? null
}

/** The next one of the right answer that is not on yet, starting from the gear that turns. */
export function nextRightOne({ board, on }: Pick<GearsState, 'board' | 'on'>): Cog | null {
  return board.answer.find(gear => !on.some(other => isSameCog(gear, other))) ?? null
}

/** For somebody who is nearly there: the pegs to use, and not what goes on them. */
export function pegsToUse({ answer }: Pick<Board, 'answer'>): Peg[] {
  return answer.map(({ across, down }) => ({ across, down }))
}

const withGears = (state: GearsState, on: Cog[]): GearsState => ({ ...state, on, turned: null })

function put(state: GearsState, { peg, size }: Extract<GearsMove, { kind: 'put' }>): GearsState {
  const gear = { across: peg.across, down: peg.down, size }
  const others = state.on.filter(other => !isAt(other, peg))
  const canGoOn = state.board.pegs.some(one => isAt(one, peg))
    && inTheTray({ board: state.board, on: others }).includes(size)
    && !state.on.some(other => isSameCog(other, gear))
    && !inTheWay(state, gear)
  return canGoOn ? withGears(state, [...others, gear]) : state
}

/**
 * Puts one right gear on. Anything in its way comes off, and so does one of its size from somewhere wrong when the tray has
 * none left. With the last of them on, whatever is not part of the answer comes off too, so asking always ends in one that works.
 */
function showOne(state: GearsState): GearsState {
  const { board, on } = state
  const next = nextRightOne(state)
  if (!next)
    return on.length === board.answer.length ? state : { ...withGears(state, board.answer), wasShown: true }
  const clear = on.filter(gear => !isAt(gear, next) && roomBetween(gear, next) >= 0)
  const spare = inTheTray({ board, on: clear }).includes(next.size) ? null : clear.find(gear => gear.size === next.size && !board.answer.some(one => isSameCog(one, gear)))
  const after = { ...withGears(state, [...clear.filter(gear => gear !== spare), next]), wasShown: true }
  return nextRightOne(after) ? after : { ...after, on: board.answer }
}

/** A board on the mat, whoever it is for: a repair, or the puzzle of the day. */
export function onThePegs(board: Board): GearsState {
  return { board, on: [], turned: null, wasShown: false, isDone: false }
}

export const gears: BenchSkill<GearsState, GearsMove> = {
  id: 'gears',

  begin: ({ part }) => {
    const board = part.gears === undefined ? undefined : boards[part.gears]
    if (!board)
      throw new Error(`There is no board of pegs for ${part.id}`)
    return onThePegs(board)
  },

  move: (state, move) => {
    if (state.isDone)
      return state
    const { board, on, turned } = state
    switch (move.kind) {
      case 'put':
        return put(state, move)
      case 'take':
        return on.some(gear => isAt(gear, move.peg)) ? withGears(state, on.filter(gear => !isAt(gear, move.peg))) : state
      case 'turn':
        return turned ? state : { ...state, turned: turnIt(board, on) }
      case 'show':
        return showOne(state)
      case 'done':
        return turned && turned.goes !== 'still' ? { ...state, isDone: true } : state
      case 'usual':
        return { ...state, on: board.answer, turned: turnIt(board, board.answer), wasShown: false, isDone: true }
    }
  },

  result: ({ isDone, turned, wasShown }) => {
    if (!isDone)
      return null
    return turned?.goes === 'right' && !wasShown ? 'neat' : 'fine'
  },
}
