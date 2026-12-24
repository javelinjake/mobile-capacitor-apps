import type { Evening } from '@ld/half-time-core'

/**
 * The go that has just finished, for its report. It is only needed until the next one, so it is not saved: opening a
 * report’s address any other way goes back to the day.
 */
let last: { id: string, evening: Evening } | null = null

export function rememberEvening(id: string, evening: Evening) {
  last = { id, evening }
}

export function lastEveningOf(id: string): Evening | undefined {
  return last?.id === id ? last.evening : undefined
}
