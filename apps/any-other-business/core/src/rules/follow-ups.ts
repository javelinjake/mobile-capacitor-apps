import type { Choice, Term } from '../types'
import { CONFIG } from '../config'
import { monthOf } from './calendar'

type Booking = Term['due'][number]

function bookedIn(due: Booking[], month: number): number {
  return due.filter(booking => booking.month === month).length
}

/** The month asked for, or the first after it with room. A full month would push a promise late. */
function firstFreeMonth(due: Booking[], month: number): number {
  let free = month
  while (bookedIn(due, free) >= CONFIG.followUpsAMonth)
    free += 1
  return free
}

/** Books the motion a choice leads to. One that would land after April is dropped: the term will be over. */
export function addFollowUp(term: Term, choice: Choice): Booking[] {
  if (!choice.followUp)
    return term.due

  const { motion, inMonths } = choice.followUp
  const alreadyComing = term.due.some(booking => booking.motion === motion)
  const alreadyHeard = term.decisions.some(decision => decision.motion === motion)
  if (alreadyComing || alreadyHeard)
    return term.due

  const month = firstFreeMonth(term.due, monthOf(term.count) + inMonths)
  return month < CONFIG.monthsAYear ? [...term.due, { motion, month }] : term.due
}
