import type { EndingId } from '../content/endings'
import type { RegularId } from '../content/regulars'
import type { Meters, Motion, Side, Term } from '../types'
import { CONFIG, MOTIONS_A_TERM } from '../config'
import { METER_ENDINGS } from '../content/endings'
import { METERS } from '../types'

/** Olive’s last motion. Approving it only ends the term if she has never been told no. */
const OLIVES_MEETING = 'olive-meeting'

function timesRefused(term: Term, regular: RegularId): number {
  return term.decisions.filter(decision => decision.regular === regular && decision.side === 'no').length
}

/** The manor takes the green once Mr Featherstone owns the lake and has the lights. */
function manorHasAnnexed(term: Term, motion: Motion, side: Side): boolean {
  return motion[side].sets === 'manor-lit' && term.facts.includes('lake-sold')
}

function oliveIsBetter(term: Term, motion: Motion, side: Side): boolean {
  return motion.id === OLIVES_MEETING && side === 'yes' && timesRefused(term, 'olive') === 0
}

/** The endings for odd behaviour. `term` is the term once the motion has been decided. */
function storyEnding(term: Term, motion: Motion, side: Side): EndingId | undefined {
  const ends = motion[side].ends
  if (ends)
    return ends
  if (manorHasAnnexed(term, motion, side))
    return 'manor-annexed'
  if (oliveIsBetter(term, motion, side))
    return 'olive-better'
  if (timesRefused(term, 'dot') >= CONFIG.endings.noToDot)
    return 'dot-relieved'
  return undefined
}

/** The ending for the first meter that has run out or filled up. */
export function meterEnding(meters: Meters): EndingId | undefined {
  for (const meter of METERS) {
    if (meters[meter] <= CONFIG.meters.empty)
      return METER_ENDINGS[meter].empty
    if (meters[meter] >= CONFIG.meters.full)
      return METER_ENDINGS[meter].full
  }
  return undefined
}

function lovedByDucks(term: Term): boolean {
  const { duckLove, duckLoveFromMonth } = CONFIG.endings
  const sinceNovember = term.decisions.slice(duckLoveFromMonth * CONFIG.motionsAMonth)
  return sinceNovember.every(decision => decision.after.ducks > duckLove)
}

/**
 * How the term has just ended, if it has. A story’s own ending comes first, because the player worked for it and a
 * meter can run out on the same motion.
 */
export function findEnding(term: Term, motion: Motion, side: Side): EndingId | undefined {
  const ending = storyEnding(term, motion, side) ?? meterEnding(term.meters)
  if (ending)
    return ending
  if (term.count < MOTIONS_A_TERM)
    return undefined
  return lovedByDucks(term) ? 'honorary-duck' : 'full-year'
}
