import type { LetterWords } from './chapters'
import { aboutWhat } from '../rules/letters'
import { awayWords, postcardWords } from './away'
import { chapterLetter } from './chapters'
import { ideaWords, printWords } from './sending'

/** What is written in each letter, by the kind it is. A new kind of letter is a line here, and one in `rules/letters.ts`. */
export const letterKinds: Record<string, (about: string) => LetterWords | undefined> = {
  chapter: chapterLetter,
  away: awayWords,
  postcard: postcardWords,
  idea: ideaWords,
  print: printWords,
}

/** The words of one that has come through the door. */
export function letterWords(id: string): LetterWords | undefined {
  const { kind, about } = aboutWhat(id)
  return letterKinds[kind]?.(about)
}
