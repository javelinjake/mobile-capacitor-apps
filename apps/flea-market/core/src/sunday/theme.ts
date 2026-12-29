import type { LineId } from '../goods/things'
import { dayKeyToNumber, dayNumberToKey, isDayKey, weekday } from '@ld/utils/date/local-time'
import { LINES } from '../goods/things'
import { FAIR } from '../numbers'

/** Every pair of lines there is: fifteen weeks before one comes round again, and no line is in two weeks running. */
const THEMES: readonly (readonly [LineId, LineId])[] = [
  ['time', 'light'],
  ['tea', 'seat'],
  ['light', 'sound'],
  ['tea', 'time'],
  ['light', 'seat'],
  ['sound', 'tea'],
  ['light', 'art'],
  ['time', 'seat'],
  ['art', 'sound'],
  ['tea', 'light'],
  ['time', 'art'],
  ['seat', 'sound'],
  ['art', 'tea'],
  ['time', 'sound'],
  ['seat', 'art'],
]

const DAYS_IN_A_WEEK = 7
/** `weekday` counts from Monday. */
const SUNDAY = 6

export const isSunday = (date: string) => isDayKey(date) && weekday(date) === SUNDAY

/** The Sunday on or before a date. */
export const lastSunday = (date: string) => dayNumberToKey(dayKeyToNumber(date) - (weekday(date) + 1) % DAYS_IN_A_WEEK)

export const nextSunday = (date: string) => dayNumberToKey(dayKeyToNumber(lastSunday(date)) + DAYS_IN_A_WEEK)

function themeFor(date: string): readonly [LineId, LineId] {
  const weeks = Math.floor((dayKeyToNumber(date) - dayKeyToNumber(FAIR.firstSunday)) / DAYS_IN_A_WEEK)
  return THEMES[((weeks % THEMES.length) + THEMES.length) % THEMES.length]!
}

/** The two lines that turn up more often on a Sunday. */
export const favouredOn = (date: string): readonly number[] => themeFor(date).map(id => LINES.findIndex(line => line.id === id))

/** “Clocks and candles” */
export function themeOf(date: string): string {
  const [first, second] = favouredOn(date).map(line => LINES[line]!.asTheme) as [string, string]
  return `${first.charAt(0).toUpperCase()}${first.slice(1)} and ${second}`
}
