import { formatNumber } from '@ld/utils/number/format-number'

/** Numbers and times, written the way the game writes them. */

const SMALL = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

/** "three", and "17". Small numbers read better as words in the middle of a sentence. */
export const inWords = (count: number) => SMALL[count] ?? formatNumber(count)

/** "Three", at the start of one. */
export const startWithWords = (count: number) => inWords(count).replace(/^./, first => first.toUpperCase())

/** "1:03", or "1:03.4" when two times are too close to tell apart. */
export function clockWords(seconds: number, hasTenths = false): string {
  const tenths = Math.max(0, Math.round(seconds * 10))
  const words = `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}`
  return hasTenths ? `${words}.${tenths % 10}` : words
}

/** "38 seconds", "a minute and 4 seconds", for a sentence and for a screen reader. */
export function secondsWords(seconds: number): string {
  const whole = Math.round(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  const restWords = rest === 1 ? '1 second' : `${rest} seconds`
  if (minutes === 0)
    return restWords
  const minuteWords = minutes === 1 ? 'a minute' : `${minutes} minutes`
  return rest === 0 ? minuteWords : `${minuteWords} and ${restWords}`
}

export const sheepWords = (count: number) => count === 1 ? '1 sheep' : `${formatNumber(count)} sheep`
