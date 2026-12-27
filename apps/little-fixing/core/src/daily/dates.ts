import { FIRST_DATE } from './numbers'

/**
 * A real date, as `2026-12-25`, and which day that is. Working out what the date is in London is the app’s business: here
 * it is only words and sums, so the same date is the same day on every phone.
 */

const WRITTEN = /^(\d{4})-(\d{2})-(\d{2})$/
/** March comes first, so that a leap day is the last day of a year and upsets nothing. */
const MONTHS_FROM_MARCH = 9
const DAYS_IN = { fourCenturies: 146097, year: 365 }

/** Days since the first of March in the year nought. */
function daysTo(year: number, month: number, day: number): number {
  const inYear = month > 2 ? year : year - 1
  const monthFromMarch = (month + MONTHS_FROM_MARCH) % 12
  const leapDays = Math.floor(inYear / 4) - Math.floor(inYear / 100) + Math.floor(inYear / 400)
  // The months from March run 31, 30, 31, 30, 31 and round again, which is what this comes to.
  return inYear * DAYS_IN.year + leapDays + Math.floor((153 * monthFromMarch + 2) / 5) + day - 1
}

/** The date of a day counted like that, written out. */
function dateOf(days: number): string {
  // A guess that is never too early, and back a year at a time to the right one.
  let year = Math.ceil(days / (DAYS_IN.fourCenturies / 400)) + 1
  while (daysTo(year, 1, 1) > days)
    year -= 1
  const month = Array.from({ length: 12 }, (_, index) => index + 1).findLast(one => daysTo(year, one, 1) <= days)!
  const inTwo = (number: number) => String(number).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${inTwo(month)}-${inTwo(days - daysTo(year, month, 1) + 1)}`
}

function daysIn(date: string): number | null {
  const [, year, month, day] = WRITTEN.exec(date) ?? []
  if (!year)
    return null
  const days = daysTo(Number(year), Number(month), Number(day))
  // The 31st of February comes out as some other date.
  return Number(month) >= 1 && Number(month) <= 12 && dateOf(days) === date ? days : null
}

const FIRST = daysIn(FIRST_DATE)!

/** Which day a date is, counted from the first one. Before that it is less than nothing. Null for anything that is not a date. */
export function dayOf(date: string): number | null {
  const days = daysIn(date)
  return days === null ? null : days - FIRST
}

/** The date some days on from the first one. */
export const dateOn = (day: number): string => dateOf(FIRST + day)
