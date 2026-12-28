import type { LetterWords } from '@ld/little-fixing-core'

/** Somebody you know, or whoever has the pen in a place you have never been. */
export const nameOf = ({ from }: Pick<LetterWords, 'from'>): string => typeof from === 'string' ? from : from.name
