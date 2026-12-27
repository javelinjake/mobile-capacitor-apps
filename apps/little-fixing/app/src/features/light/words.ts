import type { Sign } from '@ld/little-fixing-core'
import { letterAt, signsOf } from '@ld/little-fixing-core'

/** What the page about the other light has to say while you are reading it. */

export const LIGHT_TITLE = 'The other light'

export const HOW_TO = 'It’s written down below, so take as long as you like. Follow each flash round the wheel, from the middle out.'
const NOTHING_THERE = 'Nothing on the wheel is that. Go back one, and have another look.'
const NOT_THAT = 'and it didn’t flash that. Go back one, and have another look.'
const FROM_DEV = 'Dev’s got every page of it written down. He reads it out, very slowly, and he’s delighted.'

/** The one it wants next, out of a message, and nothing once you can read it all. */
export const nextLetter = (words: string, known: string): string | null => [...words].find(letter => letter !== ' ' && !known.includes(letter)) ?? null

/** Whether the way you have followed so far is the start of this letter, all of it, or somewhere else. */
export function howFar(letter: string, followed: readonly Sign[]): 'so-far' | 'there' | 'astray' {
  const signs = signsOf(letter)
  if (followed.length > signs.length || followed.some((sign, index) => sign !== signs[index]))
    return 'astray'
  return followed.length === signs.length ? 'there' : 'so-far'
}

export function astrayWords(followed: readonly Sign[]): string {
  const letter = letterAt(followed)
  return letter ? `That’s ${letter}, ${NOT_THAT}` : NOTHING_THERE
}

export const foundWords = (letter: string) => `That’s ${letter}. You’ll know it when you see it again.`
export const fromDevWords = FROM_DEV

export const LONGEST_READING = [HOW_TO, NOTHING_THERE, `That’s W, ${NOT_THAT}`, FROM_DEV]
