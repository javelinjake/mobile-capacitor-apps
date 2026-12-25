import type { Mistake, Part } from '../rules/types'
import type { BenchSkill } from './types'
import { knackOf } from './knack'
import { FIT } from './numbers'

/** How much room to leave round a part: five stops, from none at all to nearly half a millimetre. */

export type FitKind = NonNullable<Part['fit']>

export interface FitState {
  kind: FitKind
  /** The stop you are on, from 0 for no room at all. */
  stop: number
  /** Shown on the page: the right one the first time, and once you have a feel for it the ones round about it. */
  lit: readonly number[]
  /** Ruled out by a test ring. */
  crossed: readonly number[]
  isSettled: boolean
}

export type FitMove
  = | { do: 'choose', stop: number }
    /** A test ring has been printed: see `printRing`, which is what it costs. */
    | { do: 'ring' }
    | { do: 'settle' }

const STOPS = FIT.stops.map((_, stop) => stop)
export const FIT_STOPS: readonly number[] = FIT.stops

/** Which of the stops is right for something that stays put, comes on and off, or goes round. */
export const rightStop = (kind: FitKind): number => FIT.stops.indexOf(FIT.right[kind])

/** Two or more out from the right one, so it will not do. */
const isFarOut = (kind: FitKind, stop: number) => Math.abs(stop - rightStop(kind)) > FIT.fineWithin

/** What a stop comes to. One out works, and says nothing. */
export function fitAt(kind: FitKind, stop: number): 'neat' | 'fine' | Mistake {
  if (isFarOut(kind, stop))
    return stop < rightStop(kind) ? 'too-tight' : 'too-loose'
  return stop === rightStop(kind) ? 'neat' : 'fine'
}

/** What can go wrong with one of these at all. Something that stays put is never too tight: there is no stop that far out. */
export function fitMistakes(kind: FitKind): Mistake[] {
  return [...new Set(STOPS.map(stop => fitAt(kind, stop)))].filter(result => result !== 'neat' && result !== 'fine')
}

/** Printed one for this part before. What it said is still true, so it is never printed twice. */
export const ringOf = (partId: string) => `ring-${partId}`

/** Off a stop that has just been crossed out, to the nearest that has not. */
function nearestOpen(stop: number, crossed: readonly number[]): number {
  const open = STOPS.filter(other => !crossed.includes(other))
  return open.reduce((best, other) => Math.abs(other - stop) < Math.abs(best - stop) ? other : best, open[0]!)
}

function withRing(state: FitState): FitState {
  const crossed = STOPS.filter(stop => isFarOut(state.kind, stop))
  return { ...state, crossed, stop: nearestOpen(state.stop, crossed) }
}

function litFor(kind: FitKind, knack: ReturnType<typeof knackOf>): number[] {
  const right = rightStop(kind)
  if (knack === 'learning')
    return []
  return knack === 'new' ? [right] : STOPS.filter(stop => Math.abs(stop - right) <= FIT.fineWithin)
}

export const fitSkill: BenchSkill<FitState, FitMove> = {
  id: 'fit',

  /** On no room at all, which is the size you measured and nothing more. The first time, on the right one, to show you. */
  begin({ save, part }) {
    const kind = part.fit ?? 'slides'
    const knack = knackOf(save, 'fit')
    const start: FitState = { kind, stop: knack === 'new' ? rightStop(kind) : 0, lit: litFor(kind, knack), crossed: [], isSettled: false }
    return save.seen.includes(ringOf(part.id)) ? withRing(start) : start
  },

  move(state, move) {
    if (state.isSettled)
      return state
    switch (move.do) {
      case 'choose': return move.stop === state.stop || !STOPS.includes(move.stop) || state.crossed.includes(move.stop) ? state : { ...state, stop: move.stop }
      case 'ring': return state.crossed.length > 0 ? state : withRing(state)
      case 'settle': return { ...state, isSettled: true }
    }
  },

  result: ({ kind, stop, isSettled }) => isSettled ? fitAt(kind, stop) : null,
}
