import type { Axis, BenchResult, Part } from '../rules/types'
import type { BenchSkill } from './types'
import numbers from './three-skills.json'

/**
 * Which way up. A print is a stack of thin layers. Pull along them and it holds, pull them apart and it snaps. So of the
 * three ways to lay a part down one snaps, one holds but wants props under it, and one is right.
 */

export const LAYS = ['flat', 'side', 'standing'] as const
export type Lay = typeof LAYS[number]
export type WayFacts = NonNullable<Part['way']>

/** Which of its own sides points up. The layers go one on top of another along that one. */
const UP: Record<Lay, Axis> = { flat: 'height', side: 'width', standing: 'length' }

export interface WayState {
  way: WayFacts
  /** How it is lying on the mat. Nothing until you have put it down. */
  lay: Lay | null
  /** The ways you have bent one and seen. */
  bent: Lay[]
  isDone: boolean
}

export type WayMove
  = | { kind: 'lay', lay: Lay }
    /** The free test, as often as you like. */
    | { kind: 'bend' }
    /** Print it like this. */
    | { kind: 'done' }
    /** "The usual way", for somebody who knows how. */
    | { kind: 'usual' }

/** What there is to see once it is down: which side points up, whether it holds when it is pulled, and whether it overhangs. */
export function lying({ pull, props }: WayFacts, lay: Lay): { up: Axis, holds: boolean, needsProps: boolean } {
  const up = UP[lay]
  return { up, holds: up !== pull, needsProps: up === props }
}

/** The one that holds with nothing under it. */
export function rightLay(way: WayFacts): Lay {
  return LAYS.find((lay) => {
    const { holds, needsProps } = lying(way, lay)
    return holds && !needsProps
  })!
}

/** For somebody who is nearly there: the ones that hold, so the one that snaps can be crossed out. */
export function laysThatHold(way: WayFacts): Lay[] {
  return LAYS.filter(lay => lying(way, lay).holds)
}

export function howItLay(way: WayFacts, lay: Lay): BenchResult {
  const { holds, needsProps } = lying(way, lay)
  if (!holds)
    return 'snapped'
  return needsProps ? 'fine' : 'neat'
}

/** Village minutes to print it, laid the way you settled on. Props are plastic too, so it takes a third longer with them. */
export function minutesLaid(minutes: number, result: BenchResult | undefined): number {
  return result === 'fine' ? Math.ceil(minutes * numbers.way.propsTake / 100) : minutes
}

export const way: BenchSkill<WayState, WayMove> = {
  id: 'way',

  begin: ({ part }) => {
    if (!part.way)
      throw new Error(`Nobody has said which way up ${part.id} goes`)
    return { way: part.way, lay: null, bent: [], isDone: false }
  },

  move: (state, move) => {
    if (state.isDone)
      return state
    switch (move.kind) {
      case 'lay':
        return move.lay === state.lay ? state : { ...state, lay: move.lay }
      case 'bend':
        return state.lay === null || state.bent.includes(state.lay) ? state : { ...state, bent: [...state.bent, state.lay] }
      case 'done':
        return state.lay === null ? state : { ...state, isDone: true }
      case 'usual':
        return { ...state, lay: rightLay(state.way), isDone: true }
    }
  },

  result: ({ way: facts, lay, isDone }) => isDone && lay ? howItLay(facts, lay) : null,
}
