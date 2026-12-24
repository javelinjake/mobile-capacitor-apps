import type { Rng } from '@ld/utils/random/rng'
import type { EndingId } from '../content/endings'
import type { Meters, Motion, Side, Term } from '../types'
import { createRng } from '@ld/utils/random/rng'
import { CONFIG } from '../config'
import { METER_ENDINGS } from '../content/endings'
import { monthsInTheChair } from '../rules/calendar'
import { moveMeters } from '../rules/decide'
import { currentMotion, decideCurrent, startTerm, turnPage } from '../rules/term'
import { METERS } from '../types'

/**
 * Made-up players, to see how hard the deck is. Each picks the safer choice some of the time and guesses the rest.
 * `target` is the spec’s chart: how many in a hundred are still in the chair after 0, 1, 2… 12 months.
 */
export const PLAYERS = [
  { name: 'Guessing', skill: 0, target: [100, 99, 86, 61, 35, 19, 11, 5, 3, 1, 0, 0, 0] },
  { name: 'First-timer', skill: 0.6, target: [100, 100, 98, 94, 86, 77, 66, 56, 46, 36, 28, 20, 14] },
  { name: 'Regular', skill: 0.8, target: [100, 100, 100, 98, 96, 92, 87, 80, 73, 65, 57, 48, 40] },
  { name: 'Expert', skill: 0.92, target: [100, 100, 100, 100, 98, 97, 94, 91, 87, 82, 77, 69, 61] },
] as const

export interface Result {
  motions: number
  months: number
  ending: EndingId
}

/** How far each meter is from its nearest end, the most worrying first. */
function roomLeft(meters: Meters): number[] {
  return METERS.map(meter => Math.min(meters[meter], CONFIG.meters.full - meters[meter])).sort((one, other) => one - other)
}

/** The side that leaves the most worrying meter with more room. When that is a draw, the next most worrying decides. */
function saferSide(term: Term, motion: Motion): Side {
  const afterYes = roomLeft(moveMeters(term.meters, motion.yes, term.count))
  const afterNo = roomLeft(moveMeters(term.meters, motion.no, term.count))
  const deciding = afterYes.findIndex((room, index) => room !== afterNo[index])
  if (deciding === -1)
    return 'yes'
  return afterYes[deciding] > afterNo[deciding] ? 'yes' : 'no'
}

function chooseSide(term: Term, motion: Motion, skill: number, rng: Rng): Side {
  if (rng.next() < skill)
    return saferSide(term, motion)
  return rng.next() < 0.5 ? 'yes' : 'no'
}

/** Plays one term to its end. Every term is somebody’s second, so nothing is resting and Mr Rook’s welcome is done. */
export function playTerm(deck: Motion[], skill: number, seed: number): Term {
  const rng = createRng(seed).fork('player')
  let term = startTerm(deck, { number: 2, seed, byLaws: [], lastSeen: {} })
  while (!term.ending) {
    term = term.showing === 'motion'
      ? decideCurrent(deck, term, chooseSide(term, currentMotion(deck, term), skill, rng), {})
      : turnPage(deck, term, {})
  }
  return term
}

export function playTerms(deck: Motion[], skill: number, terms: number, seed: number): Result[] {
  return Array.from({ length: terms }, (_, index) => {
    const term = playTerm(deck, skill, createRng(seed).fork(index).int(0, 2 ** 31))
    return { motions: term.count, months: monthsInTheChair(term.count), ending: term.ending! }
  })
}

/** Endings that finish the year rather than cutting it short. */
export const SURVIVED: readonly EndingId[] = ['full-year', 'honorary-duck']

/** How many in a hundred were still in the chair after each month, from 0 to 12, whatever ended the others. */
export function stillInTheChair(results: Result[]): number[] {
  return Array.from({ length: CONFIG.monthsAYear + 1 }, (_, month) => {
    const lasted = results.filter(result => SURVIVED.includes(result.ending) || result.motions > month * CONFIG.motionsAMonth)
    return Math.round(lasted.length / results.length * 100)
  })
}

const LOST: EndingId[] = Object.values(METER_ENDINGS).flatMap(({ empty, full }) => [empty, full])

/**
 * The same table with only the meters able to end a term, which is what the spec’s chart measured: its made-up deck
 * had no stories. A term that a story ended leaves the count that month instead of being called a loss.
 */
export function withoutStoryEndings(results: Result[]): number[] {
  let share = 1
  const table = [100]
  for (let month = 1; month <= CONFIG.monthsAYear; month++) {
    const playing = results.filter(result => result.motions > (month - 1) * CONFIG.motionsAMonth)
    const lost = playing.filter(result => result.months === month && LOST.includes(result.ending))
    share *= playing.length > 0 ? 1 - lost.length / playing.length : 1
    table.push(Math.round(share * 100))
  }
  return table
}

export function middleLength(results: Result[]): number {
  const lengths = results.map(result => result.motions).sort((one, other) => one - other)
  return lengths[Math.floor(lengths.length / 2)]
}

/** How many terms ended each way, the most common first. */
export function endingsReached(results: Result[]): [EndingId, number][] {
  const counts = new Map<EndingId, number>()
  for (const { ending } of results)
    counts.set(ending, (counts.get(ending) ?? 0) + 1)
  return [...counts].sort((one, other) => other[1] - one[1])
}
