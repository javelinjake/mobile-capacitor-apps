import type { TrackKind } from '../track/make-track'
import { weekday } from '@ld/utils/date/local-time'
import { MIDWEEK } from '../track/make-track'

const QUICK_AND_OPEN: TrackKind = { ...MIDWEEK, corners: 9, tightest: 48 }
const SHORT_AND_FIDDLY: TrackKind = { ...MIDWEEK, corners: 14, shortest: 3600, longest: 4300 }
const LONG: TrackKind = { ...MIDWEEK, field: 1750, shortest: 4800, longest: 5600 }
const LONG_AND_FIDDLY: TrackKind = { ...LONG, corners: 14, shortest: 4600 }

export type Feel = 'Quick and open' | 'Mixed' | 'Short and fiddly' | 'Long' | 'Long and fiddly'

/** What each day of the week is like, so people learn that Mondays are quick and Sundays are long. */
export function kindFor(day: string): { feel: Feel, kind: TrackKind } {
  // 0 is Monday and 6 is Sunday.
  switch (weekday(day)) {
    case 0: return { feel: 'Quick and open', kind: QUICK_AND_OPEN }
    case 4: return { feel: 'Short and fiddly', kind: SHORT_AND_FIDDLY }
    case 5: return { feel: 'Long', kind: LONG }
    case 6: return { feel: 'Long and fiddly', kind: LONG_AND_FIDDLY }
    default: return { feel: 'Mixed', kind: MIDWEEK }
  }
}
