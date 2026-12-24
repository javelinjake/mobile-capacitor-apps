import type { Decision, Meter, Meters, Term } from '../types'
import { hashSeed } from '@ld/utils/random/rng'
import { CONFIG } from '../config'
import { CALM_LINES, CLOSING_LINES } from '../content/closing-lines'
import { ALSO_PRESENT, APOLOGIES } from '../content/months'
import { METERS } from '../types'
import { monthName } from './calendar'
import { meetingShown } from './term'

export interface MeterMove {
  meter: Meter
  value: number
  /** How far it moved: over a whole meeting in the minutes, or with one decision. */
  change: number
}

export interface Minutes {
  month: string
  /** How many different birds spoke. */
  birds: number
  alsoPresent: string
  apologies: string
  decisions: Decision[]
  moves: MeterMove[]
  closingLine: string
  /** False once the player has stopped the minutes. The page is there, but Mr Rook has written nothing on it. */
  written: boolean
}

/** The decisions of the meeting on the page. */
export function decisionsOf(term: Term, month: number): Decision[] {
  const first = month * CONFIG.motionsAMonth
  return term.decisions.slice(first, first + CONFIG.motionsAMonth)
}

/** The meters as they stood before the nth decision of the term. */
export function metersBefore(term: Term, index: number): Meters {
  if (index > 0)
    return term.decisions[index - 1].after
  const { start } = CONFIG.meters
  return { residents: start, budget: start, echo: start, ducks: start }
}

function movesBetween(before: Meters, after: Meters): MeterMove[] {
  return METERS.map(meter => ({ meter, value: after[meter], change: after[meter] - before[meter] }))
}

/** How far each meter moved with the last decision, for “up 8”. */
export function lastMoves(term: Term): MeterMove[] {
  return movesBetween(metersBefore(term, term.decisions.length - 1), term.meters)
}

/** Always the same line for the same page, so it does not change when the page is opened again. */
function choose<T>(lines: readonly T[], term: Term, label: string): T {
  return lines[hashSeed(term.seed, term.count, label) % lines.length]
}

function distanceToEnd(value: number): number {
  return Math.min(value, CONFIG.meters.full - value)
}

/** One dry line, about whichever meter is nearest an end. */
export function closingLine(term: Term): string {
  const nearest = [...METERS].sort((one, other) => distanceToEnd(term.meters[one]) - distanceToEnd(term.meters[other]))[0]
  const value = term.meters[nearest]
  if (distanceToEnd(value) > CONFIG.worry)
    return choose(CALM_LINES, term, 'closing')
  const lines = CLOSING_LINES[nearest]
  return choose(value < CONFIG.meters.start ? lines.low : lines.high, term, 'closing')
}

export function minutesOf(term: Term): Minutes {
  const month = meetingShown(term)
  const decisions = decisionsOf(term, month)
  const before = metersBefore(term, month * CONFIG.motionsAMonth)
  return {
    month: monthName(month),
    birds: new Set(decisions.map(decision => decision.regular)).size,
    alsoPresent: ALSO_PRESENT[month],
    apologies: choose(APOLOGIES, term, 'apologies'),
    decisions,
    moves: movesBetween(before, term.meters),
    closingLine: closingLine(term),
    written: !term.facts.includes('no-minutes'),
  }
}
