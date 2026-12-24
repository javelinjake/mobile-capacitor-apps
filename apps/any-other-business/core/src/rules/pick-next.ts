import type { Rng } from '@ld/utils/random/rng'
import type { RegularId } from '../content/regulars'
import type { Motion, Term } from '../types'
import { CONFIG } from '../config'
import { contradictionIn } from './by-laws'
import { monthOf } from './calendar'

/** Which term each motion was last brought in. */
export type LastSeen = Record<string, number>

/** The regulars behind the last few motions, newest last. */
function lastRegulars(term: Term): RegularId[] {
  return term.decisions.slice(-CONFIG.restRegulars).map(decision => decision.regular)
}

/** True when this regular has just brought two in a row, so a third would be too many. */
function wouldBeThree(motion: Motion, term: Term): boolean {
  const last = lastRegulars(term)
  return last.length === CONFIG.restRegulars && last.every(regular => regular === motion.regular)
}

function factsAllow(motion: Motion, term: Term): boolean {
  const hasWhatItNeeds = (motion.needs ?? []).every(fact => term.facts.includes(fact))
  const nothingInTheWay = !(motion.without ?? []).some(fact => term.facts.includes(fact))
  return hasWhatItNeeds && nothingInTheWay
}

function monthAllows(motion: Motion, term: Term): boolean {
  return !motion.months || motion.months.includes(monthOf(term.count))
}

function isResting(motion: Motion, term: Term, lastSeen: LastSeen): boolean {
  const seenIn = lastSeen[motion.id]
  return seenIn !== undefined && term.number - seenIn <= CONFIG.restTerms
}

/** Every motion that could be brought at random now, leaving out who has just spoken and what is resting. */
function canBeBrought(deck: Motion[], term: Term): Motion[] {
  const promised = new Set(term.due.map(booking => booking.motion))
  const heard = new Set(term.decisions.map(decision => decision.motion))
  const contradiction = contradictionIn(term.facts) !== undefined
  return deck.filter(motion =>
    !motion.waits
    && motion.weight > 0
    && !promised.has(motion.id)
    && (!motion.clash || contradiction)
    && !heard.has(motion.id)
    && monthAllows(motion, term)
    && factsAllow(motion, term),
  )
}

/** The follow-up to play now: the longest overdue, unless its regular has just had two in a row. */
function dueNow(deck: Motion[], term: Term): Motion | undefined {
  const month = monthOf(term.count)
  const due = term.due
    .filter(booking => booking.month <= month)
    .sort((one, other) => one.month - other.month)
    .map(booking => deck.find(motion => motion.id === booking.motion))
    .filter(motion => motion !== undefined)
  return due.find(motion => factsAllow(motion, term) && !wouldBeThree(motion, term))
}

/** The first of these lists with something in it. The deck is big enough that the later ones are only a safety net. */
function firstWithAny(...lists: Motion[][]): Motion[] {
  return lists.find(list => list.length > 0) ?? []
}

/**
 * The next motion. The deck never rescues or punishes anybody: nothing here looks at the meters.
 */
export function pickNext(deck: Motion[], term: Term, lastSeen: LastSeen, rng: Rng): Motion {
  const due = dueNow(deck, term)
  if (due)
    return due

  const possible = canBeBrought(deck, term)
  const rested = possible.filter(motion => !isResting(motion, term, lastSeen))
  const last = lastRegulars(term)
  const choices = firstWithAny(
    rested.filter(motion => !last.includes(motion.regular)),
    possible.filter(motion => !last.includes(motion.regular)),
    possible,
  )
  if (choices.length === 0)
    throw new Error('There is no motion left to bring.')

  // Sorted, so the same seed picks the same motion whatever order the files were read in.
  const inOrder = [...choices].sort((one, other) => one.id < other.id ? -1 : 1)
  return inOrder[rng.weighted(inOrder.map(motion => motion.weight))]
}
