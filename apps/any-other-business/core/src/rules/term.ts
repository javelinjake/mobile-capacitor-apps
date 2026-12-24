import type { FactId } from '../content/facts'
import type { Motion, Side, Term } from '../types'
import type { LastSeen } from './pick-next'
import { createRng } from '@ld/utils/random/rng'
import { CONFIG } from '../config'
import { byLawsFrom } from './by-laws'
import { meetingIsOver, monthOf } from './calendar'
import { decide } from './decide'
import { pickNext } from './pick-next'

/** Mr Rook’s motion, which teaches the swipe. Only the very first term opens with it. */
export const WELCOME = 'welcome'

export interface TermStart {
  number: number
  seed: number
  byLaws: FactId[]
  lastSeen: LastSeen
}

/** Puts a motion on the table. Each pick has its own dice, so replaying a term from its seed gives the same term. */
function withNextMotion(deck: Motion[], term: Term, lastSeen: LastSeen): Term {
  const rng = createRng(term.seed).fork(`motion ${term.count}`)
  return { ...term, showing: 'motion', current: pickNext(deck, term, lastSeen, rng).id }
}

export function startTerm(deck: Motion[], { number, seed, byLaws, lastSeen }: TermStart): Term {
  const { start } = CONFIG.meters
  const term: Term = {
    number,
    seed,
    count: 0,
    meters: { residents: start, budget: start, echo: start, ducks: start },
    facts: byLawsFrom(byLaws),
    due: [],
    decisions: [],
    current: WELCOME,
    showing: 'motion',
  }
  return number === 1 ? term : withNextMotion(deck, term, lastSeen)
}

export function motionById(deck: Motion[], id: string): Motion | undefined {
  return deck.find(motion => motion.id === id)
}

/** The motion on the table. */
export function currentMotion(deck: Motion[], term: Term): Motion {
  const motion = motionById(deck, term.current)
  if (!motion)
    throw new Error(`There is no motion called ${term.current}.`)
  return motion
}

/** Decides the motion on the table, then shows what comes next: another motion, the minutes, or the ending. */
export function decideCurrent(deck: Motion[], term: Term, side: Side, lastSeen: LastSeen): Term {
  if (term.ending || term.showing !== 'motion')
    return term
  const decided = decide(term, currentMotion(deck, term), side)
  if (decided.ending)
    return decided
  if (meetingIsOver(decided.count))
    return { ...decided, showing: 'minutes' }
  return withNextMotion(deck, decided, lastSeen)
}

/** The month whose minutes or front page is showing. */
export function meetingShown(term: Term): number {
  return monthOf(Math.max(0, term.count - 1))
}

/** Whether there is a front page to read after these minutes. The Echo only comes out in some months. */
export function isEchoNext(term: Term): boolean {
  return term.showing === 'minutes' && CONFIG.echoMonths.includes(meetingShown(term))
}

/** Turns over the minutes or The Echo. */
export function turnPage(deck: Motion[], term: Term, lastSeen: LastSeen): Term {
  if (term.ending || term.showing === 'motion')
    return term
  if (isEchoNext(term))
    return { ...term, showing: 'echo' }
  return withNextMotion(deck, term, lastSeen)
}
