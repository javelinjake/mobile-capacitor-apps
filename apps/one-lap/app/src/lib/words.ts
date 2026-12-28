import { UK_CLOCK, weekday } from '@ld/utils/date/local-time'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

/** The clock everybody's day runs on. */
export const RACE_CLOCK = UK_CLOCK

export const numberWords = (n: number) => NUMBERS[n] ?? String(n)
export const startWithCapital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

export const dayName = (day: string) => DAYS[weekday(day)]!
export const shortDayName = (day: string) => dayName(day).slice(0, 3)

/** `24 December` */
export const dateWords = (day: string) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`
/** `Thursday 24 December` */
export const longDate = (day: string) => `${dayName(day)} ${dateWords(day)}`

const MINUTE = 60_000

/** `5 hours left`, `12 minutes left`. Rounded down, so nobody is promised time they have not got. */
export function timeLeft(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / MINUTE)
  const hours = Math.floor(minutes / 60)
  if (hours > 0)
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} left`
  return minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} left` : 'less than a minute left'
}

/** `Beat that. You’ve got five hours.` */
export function dareWords(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / MINUTE)
  const [count, unit] = minutes >= 60 ? [Math.floor(minutes / 60), 'hour'] : [Math.max(1, minutes), 'minute']
  return `Beat that. You’ve got ${numberWords(count)} ${unit}${count === 1 ? '' : 's'}.`
}

/** `5:42`, hours and minutes, then `59s` in the last minute of all. */
export function clockLeft(ms: number): string {
  const seconds = Math.floor(Math.max(0, ms) / 1000)
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}`
}

/** `Sam and Theo`, `Sam, Theo and Priya`, `Sam, Theo and 9 others`. */
export function listNames(names: readonly string[], most = 4): string {
  if (names.length <= 1)
    return names[0] ?? ''
  if (names.length > most)
    return `${names.slice(0, most - 1).join(', ')} and ${names.length - most + 1} others`
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** `one star`, `two stars`. */
export const starsWords = (count: number) => `${numberWords(count)} ${count === 1 ? 'star' : 'stars'}`
export const peopleWords = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`
/** `Leah’s`. */
export const whose = (name: string) => `${name}’s`
