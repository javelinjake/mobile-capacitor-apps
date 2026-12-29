import type { Band } from './bands'
import type { Weekend } from './state'
import { BANDS } from './bands'
import { DAY, DAYS } from './config'

export const raining = (w: Weekend, t = w.t): boolean => DAYS[w.day].rain.some(([from, to]) => t >= from && t < to)

export interface OnStage {
  /** -1 before the first band, 3 after the last. */
  slot: number
  band: Band | null
  /** Whether there is any music at this moment. */
  on: boolean
  /** How good it is, 0 to 1 and a bit. */
  pull: number
  into: number
  left: number
}

/** Who is on, and whether they are playing. */
export function onStage(w: Weekend): OnStage {
  if (w.t < DAY.firstBand || w.t >= DAY.seconds || w.bill.length < 3)
    return { slot: w.t >= DAY.seconds ? 3 : -1, band: null, on: false, pull: 0, into: 0, left: 0 }
  const every = DAY.bandPlays + DAY.changeover
  const slot = Math.min(2, Math.floor((w.t - DAY.firstBand) / every))
  const into = w.t - DAY.firstBand - slot * every
  const band = BANDS[w.bill[slot]!]!
  const starts = band.twist === 'late' ? DAY.late : 0
  const on = into >= starts && into < DAY.bandPlays && w.silentUntil <= w.t
  let pull = band.pull
  if (slot === 2 && w.marks.includes('sulk'))
    pull -= 1
  return { slot, band, on, pull: pull / 5 + (band.twist === 'rain' && raining(w) ? 0.25 : 0), into, left: DAY.bandPlays - into }
}

/** When each band is due on, in seconds after the gates open. */
export const slotStarts = (slot: number) => DAY.firstBand + slot * (DAY.bandPlays + DAY.changeover)

/** The time on the field, in minutes after midnight, to the nearest ten. */
export function clockOf(t: number): number {
  const { opensAt, closesAt, seconds } = DAY
  return Math.min(closesAt, Math.round((opensAt + t / seconds * (closesAt - opensAt)) / 10) * 10)
}
