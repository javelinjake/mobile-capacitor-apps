import type { Axis, BenchResult, Part } from '../rules/types'
import type { BenchSkill, Knack } from './types'
import { WAY } from './numbers'

/**
 * Which way up. A print is a stack of thin layers. Pull along them and it holds, pull them apart and it snaps. So of the
 * three ways to lay a part down one snaps, one holds but wants props under it, and one is right.
 */

export const LAYS = ['flat', 'side', 'standing'] as const
export type Lay = typeof LAYS[number]
export type WayFacts = NonNullable<Part['way']>

/** Which of its own sides points up. The layers go one on top of another along that one. */
export const UP: Record<Lay, Axis> = { flat: 'height', side: 'width', standing: 'length' }

export interface WayState {
  way: WayFacts
  /** How it is lying on the mat. Nothing until you have put it down. */
  lay: Lay | null
  /** The ways you have bent one and seen. */
  bent: Lay[]
  isSettled: boolean
}

export type WayMove
  = | { do: 'lay', lay: Lay }
    /** "Bend one and see", as often as you like. */
    | { do: 'bend' }
    /** Print it like this. */
    | { do: 'settle' }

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

/** What to light: the right one the first time, and once you have a feel for it the two that hold. */
export function litLays(way: WayFacts, knack: Knack): Lay[] {
  if (knack === 'learning')
    return []
  return knack === 'new' ? [rightLay(way)] : LAYS.filter(lay => lying(way, lay).holds)
}

export function howItLay(way: WayFacts, lay: Lay): BenchResult {
  const { holds, needsProps } = lying(way, lay)
  if (!holds)
    return 'snapped'
  return needsProps ? 'fine' : 'neat'
}

/** Laid that way it hangs over nothing, so it is printed standing on props. */
export const hasProps = (result: BenchResult | undefined): boolean => result === 'fine'

/** Village minutes to print it, laid the way you settled on. Props are plastic too, so it takes a third longer with them. */
export function minutesLaid(minutes: number, result: BenchResult | undefined): number {
  return hasProps(result) ? Math.ceil(minutes * WAY.propsTake / 100) : minutes
}

export const waySkill: BenchSkill<WayState, WayMove> = {
  id: 'way',

  begin: ({ part }) => {
    if (!part.way)
      throw new Error(`Nobody has said which way up ${part.id} goes`)
    return { way: part.way, lay: null, bent: [], isSettled: false }
  },

  move: (state, move) => {
    if (state.isSettled)
      return state
    switch (move.do) {
      case 'lay':
        return move.lay === state.lay ? state : { ...state, lay: move.lay }
      case 'bend':
        return state.lay === null || state.bent.includes(state.lay) ? state : { ...state, bent: [...state.bent, state.lay] }
      case 'settle':
        return state.lay === null ? state : { ...state, isSettled: true }
    }
  },

  result: ({ way, lay, isSettled }) => isSettled && lay ? howItLay(way, lay) : null,
}
