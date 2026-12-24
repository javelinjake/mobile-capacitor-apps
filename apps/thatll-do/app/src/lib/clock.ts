import { trialWeekOf } from '@ld/thatll-do-core'
import { addDays, dayKey, UK_CLOCK } from '@ld/utils/date/local-time'

/**
 * The game's clocks, kept out of components. The flock is on the phone, so the phone's own day decides when the neighbour
 * is free again. The trial is everybody's, so its week is always read from the server's clock once there is one, and
 * always in UK time, wherever the phone is.
 */

/** Days the playtest tools have skipped ahead. Always 0 for players. */
let daysAhead = 0
/** How far the phone's clock is behind the server's, in milliseconds, once the server has said. */
let behindServer = 0

export function skipDays(days: number) {
  daysAhead += days
}

/** What the server said the time was, and when the answer came. */
export function learnServerTime(serverNow: number, arrivedAt = Date.now()) {
  behindServer = serverNow - arrivedAt
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** The phone's own date, as 'YYYY-MM-DD'. */
export function today(): string {
  const now = new Date()
  return addDays(`${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`, daysAhead)
}

/** The Monday of the trial that is on now. */
export function trialWeekNow(): string {
  return trialWeekOf(addDays(dayKey(Date.now() + behindServer, UK_CLOCK), daysAhead))
}
