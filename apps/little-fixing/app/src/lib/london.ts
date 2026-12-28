/** The date in London, wherever the phone is and whatever time it is there. The puzzle of the day turns over with it. */

const CALENDAR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })

/** "2026-12-27". Give it a moment, in milliseconds. */
export function dateInLondon(moment: number): string {
  const parts = Object.fromEntries(CALENDAR.formatToParts(moment).map(({ type, value }) => [type, value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

/** By this phone’s own clock. There is nothing to win by changing it: a date only ever counts once. */
export const todayInLondon = (): string => dateInLondon(Date.now())
