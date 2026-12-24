import type { Clue, ClueState, Person, Seating, Wedding } from '../types'
import { chairOnTheLeftOf, isNear, seatsBetween } from './neighbours'

/** The parts of a wedding that decide a clue. */
export type Room = Pick<Wedding, 'seats' | 'features'>

function yesNo(met: boolean): ClueState {
  return met ? 'yes' : 'no'
}

/**
 * Is this clue met? Yes, no, or not yet when somebody in it is still standing. The game, the solver and the grader all
 * ask this one function.
 */
export function clueHolds(clue: Clue, seating: Seating, wedding: Room): ClueState {
  const chairA = seating[clue.a]
  if (chairA === undefined)
    return 'not yet'

  if ('feature' in clue) {
    const near = isNear(wedding, chairA, clue.feature)
    return yesNo(clue.kind === 'atFeature' ? near : !near)
  }

  const chairB = seating[clue.b]
  if (chairB === undefined)
    return 'not yet'

  const apart = seatsBetween(chairA, chairB, wedding.seats)
  switch (clue.kind) {
    case 'apart': return yesNo(apart !== 1)
    case 'together': return yesNo(apart === 1)
    case 'opposite': return yesNo(apart === wedding.seats / 2)
    case 'oneBetween': return yesNo(apart === 2)
    case 'leftOf': return yesNo(chairA === chairOnTheLeftOf(chairB, wedding.seats))
  }
}

/** Everybody a clue is about: one person or two. */
export function peopleIn(clue: Clue): Person[] {
  return 'b' in clue ? [clue.a, clue.b] : [clue.a]
}
