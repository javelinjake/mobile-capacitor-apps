import type { TrackId } from '../types'
import type { TrackKind } from './make-track'
import { weekday } from '@ld/utils/date/local-time'
import { levelById } from '../levels/cups'
import { MIDWEEK } from './make-track'

export type Feel = 'Quick and open' | 'Mixed' | 'Short and fiddly' | 'Long' | 'Long and fiddly'

const LONG: TrackKind = { ...MIDWEEK, field: 1750, shortest: 4800, longest: 5600 }

/** What a track of each sort is made with. */
export const KINDS: Readonly<Record<Feel, TrackKind>> = {
  'Quick and open': { ...MIDWEEK, corners: 9, tightest: 48 },
  'Mixed': MIDWEEK,
  'Short and fiddly': { ...MIDWEEK, corners: 14, shortest: 3600, longest: 4300 },
  'Long': LONG,
  'Long and fiddly': { ...LONG, corners: 14, shortest: 4600 },
}

/** Monday to Sunday, so people learn that Mondays are quick and Sundays are long. */
const WEEK: readonly Feel[] = ['Quick and open', 'Mixed', 'Mixed', 'Mixed', 'Short and fiddly', 'Long', 'Long and fiddly']

/** What a track is like: a level by its cup, and a day by its day of the week. */
export const feelOf = (id: TrackId): Feel => levelById(id)?.cup.feel ?? WEEK[weekday(id)]!
