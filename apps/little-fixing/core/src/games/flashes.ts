/**
 * Reading a light. Every letter is a few flashes, short or long, and the code wheel finds which: one ring to a flash, and
 * you follow it to a letter. This is the code ships have always used, so a player who knows it is right, and one who does
 * not might by the end.
 */

/** `.` is a short flash, and `-` is a long one. */
export type Sign = '.' | '-'

const CODE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
}
const LETTERS = new Map(Object.entries(CODE).map(([letter, signs]) => [signs, letter]))

/** The most flashes there are in a letter, and so the rings on the wheel. */
export const RINGS = 4

export const signsOf = (letter: string): Sign[] => [...CODE[letter] ?? ''] as Sign[]

/** Where the wheel has stopped. Nothing for the one or two places that no letter is. */
export const letterAt = (signs: readonly Sign[]): string | null => LETTERS.get(signs.join('')) ?? null

/** Every place on one ring of the wheel, from all shorts round to all longs. `ring` is 1 for the two in the middle. */
export function onRing(ring: number): { signs: Sign[], letter: string | null }[] {
  return Array.from({ length: 2 ** ring }, (_, place) => {
    const signs = Array.from({ length: ring }, (_, digit): Sign => (place >> (ring - 1 - digit)) % 2 === 1 ? '-' : '.')
    return { signs, letter: letterAt(signs) }
  })
}

/** "short, long, short", for reading out. */
export const signsAloud = (signs: readonly Sign[]): string => signs.map(sign => sign === '.' ? 'short' : 'long').join(', ')

/** The light on or off, and for how many beats: a long is three shorts, with one between flashes, three between letters and seven between words. */
export interface Beat {
  isLit: boolean
  beats: number
}

export function flashesFor(words: string): Beat[] {
  const beats: Beat[] = []
  words.split(' ').forEach((word, wordIndex) => {
    if (wordIndex > 0)
      beats.push({ isLit: false, beats: 7 })
    ;[...word].forEach((letter, letterIndex) => {
      if (letterIndex > 0)
        beats.push({ isLit: false, beats: 3 })
      signsOf(letter).forEach((sign, index) => {
        if (index > 0)
          beats.push({ isLit: false, beats: 1 })
        beats.push({ isLit: true, beats: sign === '.' ? 1 : 3 })
      })
    })
  })
  return beats
}

/** Real milliseconds in a beat. Slow enough to write down, and at a flash and a half a second it is well under what can harm anybody. */
export const BEAT = 340
const REST_BEATS = 12

/** Whether it is lit this many milliseconds in. It says it all, rests, and says it again. */
export function isLitAt(words: string, milliseconds: number): boolean {
  const beats = flashesFor(words)
  const whole = beats.reduce((sum, beat) => sum + beat.beats, 0) + REST_BEATS
  let left = Math.floor(milliseconds / BEAT) % whole
  for (const { isLit, beats: length } of beats) {
    if (left < length)
      return isLit
    left -= length
  }
  return false
}
