import type { Person, Playing, Wedding } from '@ld/not-next-to-keith-core'
import { isCouple, moveGuest, sendBack, undo, whoIsIn } from '@ld/not-next-to-keith-core'

/** What is on the table and in the player's hand. */
export interface TableState {
  playing: Playing
  /** Who is picked up. */
  held: Person | null
  /** With "Show clashes straight away" off: Check has been pressed and nothing has moved since. */
  checked: boolean
}

export function sitDownToPlay(playing: Playing): TableState {
  return { playing, held: null, checked: false }
}

/** A new seating puts whoever was held down, and needs checking again. */
function afterMove(state: TableState, playing: Playing): TableState {
  return playing === state.playing ? { ...state, held: null } : { playing, held: null, checked: false }
}

/** Tapping a guest picks them up. Tapping them again puts them down. The couple stay where they are. */
export function tapGuest(wedding: Wedding, state: TableState, person: Person): TableState {
  if (isCouple(wedding, person))
    return state
  return { ...state, held: state.held === person ? null : person }
}

/**
 * Tapping a chair with somebody in hand seats them there, swapping if it is taken. With nobody in hand it picks up
 * whoever is in it. An empty chair with nobody in hand is for pencilling in, which the screen looks after.
 */
export function tapChair(wedding: Wedding, state: TableState, chair: number): TableState {
  const sitting = whoIsIn(state.playing.seating, chair)
  if (state.held !== null && state.held !== sitting)
    return dropInto(wedding, state, state.held, chair)
  return sitting === undefined ? state : tapGuest(wedding, state, sitting)
}

/** Letting go of a guest over a chair. The same rule as tapping. */
export function dropInto(wedding: Wedding, state: TableState, person: Person, chair: number): TableState {
  return afterMove(state, moveGuest(wedding, state.playing, person, chair))
}

/** Letting go of a guest away from the table, or pressing "Stand up". */
export function dropBack(wedding: Wedding, state: TableState, person: Person): TableState {
  return afterMove(state, sendBack(wedding, state.playing, person))
}

export function takeBack(state: TableState): TableState {
  return afterMove(state, undo(state.playing))
}
