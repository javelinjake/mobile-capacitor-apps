import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { NAME } from '../numbers'

/** One space between words and none at the ends. */
export const tidyName = (typed: string) => typed.normalize('NFC').replace(/\s+/g, ' ').trim()

/** Letters as somebody counts them, so an é is one however it was typed. */
export const lettersIn = (name: string) => [...name].length

export type NameProblem = 'empty' | 'long' | 'odd' | 'blocked'

/** Letters of any alphabet, a few numbers, and what turns up in names. No emoji, no addresses, no phone numbers. */
const ALLOWED = /^[\p{L}\p{M}\p{N} .,'’!?&-]+$/u
const ADDRESS = /www|\.\p{L}{2,}/iu

/**
 * Why a name can't go on a jar, or null. Strangers further down the family read it. The app asks so it can answer at
 * once, and the server asks again, because an old version of the app would not know a word blocked since.
 */
export function nameProblem(typed: unknown): NameProblem | null {
  if (typeof typed !== 'string')
    return 'empty'
  const name = tidyName(typed)
  if (!/[\p{L}\p{N}]/u.test(name))
    return name === '' ? 'empty' : 'odd'
  if (lettersIn(name) > NAME.longest)
    return 'long'
  if (!ALLOWED.test(name) || ADDRESS.test(name) || (name.match(/\p{N}/gu)?.length ?? 0) > NAME.mostDigits)
    return 'odd'
  return hasBlockedWord(name) ? 'blocked' : null
}

const PROBLEMS: Record<NameProblem, string> = {
  empty: 'He needs a name.',
  long: `That won’t fit on the label. ${NAME.longest} letters at most.`,
  odd: 'Letters and a few numbers only.',
  blocked: 'Not that one. Strangers will read it.',
}
export const sayNameProblem = (problem: NameProblem) => PROBLEMS[problem]
