import { CONFIG } from '../config'
import { MONTHS } from '../content/months'

/** Which month a motion belongs to, from how many were decided before it. 0 is May. */
export function monthOf(count: number): number {
  return Math.min(Math.floor(count / CONFIG.motionsAMonth), CONFIG.monthsAYear - 1)
}

/** "Item 3 of 4": where a motion comes in its meeting, from 1. */
export function itemOf(count: number): number {
  return count % CONFIG.motionsAMonth + 1
}

export function monthName(month: number): string {
  return MONTHS[month]
}

/** True when the motion just decided was the last of its meeting. */
export function meetingIsOver(count: number): boolean {
  return count > 0 && count % CONFIG.motionsAMonth === 0
}

/** How many months somebody has sat in the chair, counting the one they are in. */
export function monthsInTheChair(decided: number): number {
  return decided === 0 ? 0 : monthOf(decided - 1) + 1
}
