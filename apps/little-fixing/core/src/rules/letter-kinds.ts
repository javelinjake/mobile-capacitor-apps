import type { Save, Village } from './types'

/** What a letter is, and what a kind of letter has to say for itself. The kinds are in `letters.ts`. */

export interface Letter {
  id: string
  /** The day it came. */
  day: number
  isRead?: true
}

export interface LetterKind {
  /** What its ids begin with. */
  kind: string
  /** Everything it would send this morning, the soonest wanted first. It need not look at what has come already. */
  due: (village: Village, morning: Save) => string[]
  /** Whether this version of the game knows the letter. One that it does not is let go of. */
  isKnown: (about: string) => boolean
}

/** "chapter" and "other-light", out of `chapter:other-light`. */
export function aboutWhat(id: string): { kind: string, about: string } {
  const colon = id.indexOf(':')
  return { kind: id.slice(0, colon), about: id.slice(colon + 1) }
}
