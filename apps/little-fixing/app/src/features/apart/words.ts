import { apart, BREAKS, kerbWords } from '@ld/little-fixing-core'

/** What the page says while you are at it. The words themselves are in the core, where they are measured. */

const { creaks, TAP_ONE, BACK_TO_IT, ALL_OUT } = kerbWords
const longestOf = (all: readonly string[]) => all.reduce((longest, words) => words.length > longest.length ? words : longest, '')

export const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** Why it will not come. */
export function heldWords(thing: apart.Thing, pulls: apart.Pulls, id: string): string {
  const stuck = thing.pieces.find(piece => piece.id === id)?.stuck
  return creaks(apart.onTopOf(thing, pulls, id).map(({ name }) => name), apart.takeFirst(thing, pulls, id).map(({ name }) => name), stuck)
}

/** The most this thing will ever have to say, so there is always room for it. */
export function longestFor(thing: apart.Thing): string {
  const names = longestOf(thing.pieces.map(({ name }) => name))
  return longestOf([TAP_ONE, BACK_TO_IT, ALL_OUT, creaks([names], []), ...thing.pieces.flatMap(({ says, stuck }) => [...says, creaks([], [], stuck)])])
}

export const LONGEST_WHY = longestOf([...Object.values(kerbWords.notThat), ...apart.THINGS.map(kerbWords.askWhy)])
export const LONGEST_ANSWER = longestOf(apart.THINGS.map(thing => kerbWords.rightAnswer(thing, BREAKS.find(({ id }) => id === thing.failed.how)!.name)))
export const LONGEST_KEPT = longestOf(apart.THINGS.map(kerbWords.keptDrawing))
