import type { PlacedRow, TrialGo } from './score'
import { trialFor } from './field'
import { TRIAL_GOES, TRIAL_SHEEP } from './score'

/** The most people on one table. */
export const TABLE_PLACES = 30

export const LONGEST_NAME = 14

/** What the server says about somebody's table, after anything they do to it. */
export interface TrialTable {
  /** The server's clock, in milliseconds. */
  now: number
  /** The trial that is on. */
  week: string
  /** Best first. Nobody's, until they start one or join one. */
  table: { code: string, rows: (PlacedRow & { isYou: boolean })[] } | null
  /** The weeks of the trials they have won. */
  won: string[]
}

/** A go as the phone sends it. The time and the number lost, and which go it was. */
export interface SentGo extends TrialGo { week: string }

/** Nobody gets sixty sheep home quicker than this. The robot dog's best is half as long again. */
const QUICKEST = 4

/** Whether a go could have happened. It is not proof that it did: see "Not checked" in docs/products/thatll-do. */
export function isPossible({ week, go, seconds, lost }: SentGo): boolean {
  const isWhole = [go, lost, Math.round(seconds * 10)].every(Number.isInteger) && Math.abs(seconds * 10 - Math.round(seconds * 10)) < 1e-6
  // Dusk can fall part of the way through a step, and phones round differently.
  return isWhole && go >= 1 && go <= TRIAL_GOES && lost >= 0 && lost <= TRIAL_SHEEP && seconds >= QUICKEST && seconds <= trialFor(week).seconds + 1
}

/** A first name as the table shows it, or nothing if it will not do. Letters from any language, and what joins them. */
export function tidyName(value: unknown): string | undefined {
  const name = typeof value === 'string' ? value.normalize('NFC').replace(/\s+/g, ' ').trim() : ''
  const isName = name.length > 0 && [...name].length <= LONGEST_NAME && /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(name)
  return isName ? name : undefined
}
