import type { clocksGame } from '@ld/little-fixing-core'
import type { CloseUp } from './parts'
import { cyrilsClock, mrColesClock, tomaszsClock } from './down-the-line'
import { cooker, cuckoo, devsFour, patsClock } from './indoors'
import { departures, sundial, tideClock } from './outdoors'

/** All ten of the clocks, close to, and where on each of them a finger does something. */
export const CLOSE_UPS: Record<clocksGame.AnyClockId, CloseUp> = {
  'kitchen': cooker,
  'post-office': patsClock,
  'cafe': cuckoo,
  'flats': devsFour,
  'allotments': sundial,
  'station': departures,
  'works': tomaszsClock,
  'arcade': mrColesClock,
  'harbour': tideClock,
  'much-rattling': cyrilsClock,
}
