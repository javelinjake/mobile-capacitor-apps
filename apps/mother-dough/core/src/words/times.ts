import { DAY, HOUR, MINUTE } from '../numbers'

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
export const numberWord = (count: number) => NUMBERS[count] ?? String(count)

const ORDINALS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
function ending(count: number): string {
  if (count % 100 >= 11 && count % 100 <= 13)
    return 'th'
  return ['th', 'st', 'nd', 'rd'][count % 10] ?? 'th'
}
/** "fifth", and "13th" once the words get long. */
export const ordinalWord = (count: number) => ORDINALS[count] || `${count}${ending(count)}`

export const startSentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** "about 40 minutes", "about seven hours", "about two and a half hours". Never exact, because he isn't. */
export function aboutHowLong(time: number): string {
  if (time < 3 * MINUTE)
    return 'any minute now'
  const minutes = Math.round(time / MINUTE / 5) * 5
  if (minutes < 55)
    return `about ${Math.max(5, minutes)} minutes`
  const halves = Math.round(time / HOUR * 2)
  if (halves <= 2)
    return 'about an hour'
  if (halves === 3)
    return 'about an hour and a half'
  return `about ${numberWord(Math.floor(halves / 2))}${halves % 2 ? ' and a half' : ''} hours`
}

/** The day and the hour it is somewhere. The phone's own, passed in, so the rules never look at a clock. */
export interface LocalTime { /** 'YYYY-MM-DD' */ day: string, hour: number }

const DAYS = ['Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday']
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY)

/** "tonight", "tomorrow morning", "Friday night". The small hours belong to the night before. */
export function sayWhen(then: LocalTime, now: LocalTime): string {
  const isSmallHours = then.hour < 5
  const thatDay = dayNumber(then.day) - (isSmallHours ? 1 : 0)
  const today = dayNumber(now.day) - (now.hour < 5 ? 1 : 0)
  const part = isSmallHours || then.hour >= 20 ? 'night' : then.hour < 12 ? 'morning' : then.hour < 17 ? 'afternoon' : 'evening'
  if (thatDay <= today)
    return part === 'night' ? 'tonight' : `this ${part}`
  return thatDay === today + 1 ? `tomorrow ${part}` : `${DAYS[thatDay % 7]} ${part}`
}
