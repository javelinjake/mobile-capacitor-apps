import type { Save } from './types'
import { soFarWith } from './big-day-prints'
import { bigDays, firstDayOf } from './big-days'
import { DAYS_IN_A_MONTH, DAYS_IN_A_YEAR, MONTHS, yearOf } from './calendar'

/** Which clocks have gone forward, and which are an hour out until they all go back. The day itself is in `games/clocks-forward`. */

const ID = 'clocks-forward'
const FORWARD = firstDayOf(bigDays.find(({ id }) => id === ID)!)
/** The last Sunday in October, the autumn after. */
const BACK = DAYS_IN_A_YEAR + (MONTHS.indexOf('October') + 1) * DAYS_IN_A_MONTH
/** Cyril would do it in his sleep, so his is never out. */
const NEVER_OUT = 'much-rattling'

const listed = (answer = '') => answer.split(',').filter(id => id !== '')

/** The ones that have been put on, on the day of it, or since. */
export function putOnThisYear(save: Save): string[] {
  const { year, answer } = soFarWith(save, ID)
  return year === yearOf(save.day) ? listed(answer) : []
}

/**
 * One that nobody put on, from the day after until the clocks go back. Only once you have been round some of them: for
 * somebody who never went, Arthur went round himself and did the lot.
 */
export function isAnHourOut(save: Save, clock: string): boolean {
  const { year, went, answer, isGoing } = soFarWith(save, ID)
  if (!went || isGoing || clock === NEVER_OUT)
    return false
  const sinceMay = save.day - DAYS_IN_A_YEAR * (year - 1)
  return sinceMay > FORWARD && sinceMay < BACK && !listed(answer).includes(clock)
}
