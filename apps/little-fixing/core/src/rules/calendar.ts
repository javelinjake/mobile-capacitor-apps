import { rules } from './village'

/** The days of the week, the months, and the times of day the rules turn on. Day 1 is a Monday in May, and minutes count from midnight. */

export const DAY_STARTS = rules.day.starts
export const BEDTIME = rules.day.bedtime
export const QUIET_FROM = rules.day.quietFrom
export const NOD_OFF = rules.day.nodOff
export const FULL_DAY = 24 * 60

const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
export type DayName = typeof NAMES[number]

/** "Tuesday", for "That’s Tuesday done". */
export function dayName(day: number): DayName {
  return NAMES[(day - 1) % 7]!
}

/** "Tue", for the clock. */
export function weekday(day: number): string {
  return dayName(day).slice(0, 3)
}

export const isMonday = (day: number) => dayName(day) === 'Monday'
/** The Monday of a day’s own week. */
export const mondayOf = (day: number) => day - (day - 1) % NAMES.length
export const isFriday = (day: number) => dayName(day) === 'Friday'
export const isSaturday = (day: number) => dayName(day) === 'Saturday'

/** A month is one week long, Monday to Sunday, and a year is twelve of them. It begins in May, because the game does. */
export const MONTHS = ['May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March', 'April'] as const
export type Month = typeof MONTHS[number]
export const DAYS_IN_A_MONTH = 7
export const DAYS_IN_A_YEAR = DAYS_IN_A_MONTH * MONTHS.length

export function monthOf(day: number): Month {
  return MONTHS[Math.floor((day - 1) / DAYS_IN_A_MONTH) % MONTHS.length]!
}

/** 1 for the first year, May to April. */
export function yearOf(day: number): number {
  return Math.floor((day - 1) / DAYS_IN_A_YEAR) + 1
}

/** The months as they are written on a wall calendar: whole if they are short, and "Sept" if they are not. */
const LONGEST_WHOLE = 5
function shortMonth(month: Month): string {
  if (month.length <= LONGEST_WHOLE)
    return month
  return month === 'September' ? 'Sept' : month.slice(0, 3)
}

/**
 * "Tue, June", wherever the day is shown, and "Fri, Sept" so that it fits beside the printer on the smallest phone. There is
 * one of each weekday in a month, so nothing ever needs a number.
 */
export const dayAndMonth = (day: number) => `${weekday(day)}, ${shortMonth(monthOf(day))}`

/**
 * "a Tuesday in June", in the middle of a sentence. From the same month a year on it says how long ago that was: June comes
 * round again. Until then there is only the one June it can be, and a day in April is not last year on the first of May.
 */
export function dayInWords(day: number, today: number): string {
  const years = Math.floor((firstOfTheMonth(today) - firstOfTheMonth(day)) / DAYS_IN_A_YEAR)
  return `a ${dayName(day)} in ${monthOf(day)}${years === 0 ? '' : years === 1 ? ', last year' : `, ${years} years ago`}`
}

/** The day this month began. */
export function firstOfTheMonth(day: number): number {
  return day - (day - 1) % DAYS_IN_A_MONTH
}

/** From when you get up until it goes quiet: when Bex, Tomasz and Wren are about. After that it is Dev’s night shift. */
export function isDaytime(minute: number): boolean {
  return minute >= DAY_STARTS && minute < QUIET_FROM
}
