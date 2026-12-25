import { rules } from './village'

/** The days of the week and the times of day the rules turn on. Day 1 is a Monday, and minutes count from midnight. */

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
export const isFriday = (day: number) => dayName(day) === 'Friday'
export const isSaturday = (day: number) => dayName(day) === 'Saturday'

/** From when you get up until it goes quiet: when Bex, Tomasz and Wren are about. After that it is Dev’s night shift. */
export function isDaytime(minute: number): boolean {
  return minute >= DAY_STARTS && minute < QUIET_FROM
}
