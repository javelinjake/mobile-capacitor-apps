import type { Gap, Sign } from '@ld/little-fixing-core'
import { gapWords, letterAt, signsOf, SPRAY } from '@ld/little-fixing-core'

/** What the page about the other light has to say while you are reading it. */

export const LIGHT_TITLE = 'The other light'

export const HOW_TO = 'It’s all written down, so there’s no hurry. Follow each flash round the wheel, from the middle.'
const NOTHING_THERE = 'Nothing on the wheel is that. Go back one, and have another look.'
const NOT_THAT = 'and it didn’t flash that. Go back one, and have another look.'
const FROM_DEV = 'Dev’s got every page of it written down. He reads it out, very slowly, and he’s delighted.'

/** The one it wants next, out of a message, and nothing once you can read it all. Any that a wave got in front of come last. */
export function nextLetter(words: string, known: string, gaps: readonly Gap[] = []): string | null {
  const left = [...words].filter(letter => letter !== ' ' && !known.includes(letter))
  return left.find(letter => !gaps.some(gap => gap.letter === letter)) ?? left[0] ?? null
}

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

/** What it says as you walk up, when some of it is behind a wave: before you have read the rest, and after. */
export const firstWords = (letter: string | null, gaps: readonly Gap[] = []): string => gaps.length === 0 ? HOW_TO : gapWords[letter ?? '']?.asks ?? SPRAY

export const LONGEST_READING = [HOW_TO, NOTHING_THERE, `That’s W, ${NOT_THAT}`, FROM_DEV]
/** The same, for a message with some spray in front of it. What finding one of them says has what the next one asks after it. */
const SPRAY_WORDS = Object.values(gapWords)
const FOUND_AND_NEXT = SPRAY_WORDS.flatMap(found => SPRAY_WORDS.filter(next => found.right && next !== found).map(next => `${found.right} ${next.asks}`))
export const LONGEST_IN_SPRAY = [...LONGEST_READING, SPRAY, ...FOUND_AND_NEXT, ...SPRAY_WORDS.flatMap(({ asks, wrong }) => [asks, ...Object.values(wrong)])]
