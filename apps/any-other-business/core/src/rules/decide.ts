import type { Choice, Meter, Meters, Motion, Side, Term } from '../types'
import { CONFIG } from '../config'
import { METERS } from '../types'
import { addFact, removeFact } from './by-laws'
import { monthOf } from './calendar'
import { findEnding } from './endings'
import { addFollowUp } from './follow-ups'

/** How much bigger changes are by now. 0.8 in May, 1.35 in April. */
export function strength(count: number): number {
  return CONFIG.strength.first + CONFIG.strength.eachMonth * monthOf(count)
}

/** What a choice will do to one meter if it is made now. */
export function changeTo(meter: Meter, choice: Choice, count: number): number {
  const change = Math.round((choice.moves[meter] ?? 0) * strength(count))
  // Rounding a small minus gives -0, which would show up as "down 0".
  return change === 0 ? 0 : change
}

function clamp(value: number): number {
  return Math.min(CONFIG.meters.full, Math.max(CONFIG.meters.empty, value))
}

export function moveMeters(meters: Meters, choice: Choice, count: number): Meters {
  const next = { ...meters }
  for (const meter of METERS)
    next[meter] = clamp(meters[meter] + changeTo(meter, choice, count))
  return next
}

/** One decision goes in and a new term comes out. Nothing is changed in place. */
export function decide(term: Term, motion: Motion, side: Side): Term {
  const choice = motion[side]
  const meters = moveMeters(term.meters, choice, term.count)
  const next: Term = {
    ...term,
    count: term.count + 1,
    meters,
    facts: addFact(removeFact(term.facts, choice.clears), choice.sets),
    due: addFollowUp(term, choice).filter(booking => booking.motion !== motion.id),
    decisions: [...term.decisions, { motion: motion.id, regular: motion.regular, side, after: meters }],
  }
  const ending = findEnding(next, motion, side)
  return ending ? { ...next, ending } : next
}
