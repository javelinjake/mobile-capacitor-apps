/**
 * Numbers for sentences, so copy is built from the config it describes and never says one thing while the rules do
 * another: "Six rounds", "best of five", "two hours".
 */

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** A count as a word, the way copy writes small numbers: "six". Past twelve, or for a fraction, the digits. */
export function inWords(count: number): string {
  return Number.isInteger(count) && count >= 0 && count < SMALL.length ? SMALL[count] : String(count)
}

/** Words to start a sentence: "ten questions" becomes "Ten questions". */
export function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Seconds in digits, as a timer shows them: 25_000 is "25". */
export function seconds(ms: number): string {
  return String(ms / SECOND)
}

/** A length of time in words, in the largest unit it fills exactly: "a day", "two hours", "half a minute", "90 seconds". */
export function durationWords(ms: number): string {
  const units: [number, string, string][] = [[DAY, 'day', 'a day'], [HOUR, 'hour', 'an hour'], [MINUTE, 'minute', 'a minute']]
  for (const [size, unit, one] of units) {
    if (ms % size === 0)
      return ms === size ? one : `${inWords(ms / size)} ${unit}s`
  }
  if (ms === MINUTE / 2)
    return 'half a minute'
  return ms === SECOND ? 'a second' : `${seconds(ms)} seconds`
}

/** "3, 2 and 1". */
export function andList(items: string[]): string {
  if (items.length <= 1)
    return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
