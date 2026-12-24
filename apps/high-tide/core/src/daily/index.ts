import type { Beach, Round } from '../tide/types'
import { dayKeyToNumber } from '@ld/utils/date/local-time'
import { WIDE } from '../tide/numbers'
import MADE from './dailies.json' with { type: 'json' }

/** The first day there was a beach. Nothing before it can be played. */
export const FIRST_DAILY = '2026-12-24'

/** The hundred that have been made, solved and looked at. `scripts/make-dailies.ts` writes them. */
export const DAILIES = MADE as readonly Beach[]

const flip = <Place extends Round>(place: Place): Place => ({ ...place, x: WIDE - place.x })

/** The same beach in a mirror: a different one to look at, and exactly as hard. */
export function flipBeach(beach: Beach): Beach {
  const { castle, otherCastle, lumps, rocks, springs, lean } = beach
  return {
    ...beach,
    castle: flip(castle),
    ...(otherCastle ? { otherCastle: flip(otherCastle) } : {}),
    ...(lumps ? { lumps: lumps.map(flip) } : {}),
    ...(rocks ? { rocks: rocks.map(flip) } : {}),
    ...(springs ? { springs: springs.map(flip) } : {}),
    ...(lean ? { lean: -lean } : {}),
  }
}

/**
 * The beach for a date, the same on every phone with nothing to ask. The hundred go by in order, then again as in a
 * mirror, and round. Undefined before the first day.
 */
export function dailyFor(date: string): Beach | undefined {
  const day = dayKeyToNumber(date) - dayKeyToNumber(FIRST_DAILY)
  const beach = day < 0 ? undefined : DAILIES[day % DAILIES.length]
  if (!beach)
    return undefined
  return Math.floor(day / DAILIES.length) % 2 === 1 ? flipBeach(beach) : beach
}
