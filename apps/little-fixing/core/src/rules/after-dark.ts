import type { Save } from './types'
import { bigDayFor, isOverForYou } from './big-day-prints'
import { monthOf } from './calendar'
import { rules } from './village'
import { weatherOn } from './weather'

/** Half an hour after the last of the daylight, whatever month it is. */
export const properlyDark = (day: number) => rules.daylight[monthOf(day)].blueFrom + 30

/** What there has to be left of a big day once it is dark, for you to get down there and do your part. */
const TIME_TO_GET_THERE = 60

/**
 * Whether you can stay up at the window until it is dark. Not in fog: there is nothing to see. And not when waiting for the
 * dark would take you past a big day you have still to go to, because that comes round once a year and this can wait.
 */
export function canWaitForTheDark(save: Save): boolean {
  if (weatherOn(save) === 'fog')
    return false
  const today = bigDayFor(save, save.day)
  const dark = properlyDark(save.day)
  return !today || save.minute >= dark || isOverForYou(save, today.big.id) || save.minute >= today.big.closes || dark + TIME_TO_GET_THERE <= today.big.closes
}
