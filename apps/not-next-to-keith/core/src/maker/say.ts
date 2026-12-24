import type { Rng } from '@ld/utils/random/rng'
import type { Clue, SpokenClue } from '../types'
import { waysToSay } from '../family/wording'

/** How often a line only this family would say is picked over a general one, when there is one. */
const PERSONAL_CHANCE = 0.7

/** The start of a sentence with the names taken out, near enough to tell two clues said the same way apart. */
function shapeOf(words: string, clue: Clue): string {
  const names = 'b' in clue ? [clue.a, clue.b] : [clue.a]
  return names.reduce((shape, name) => shape.replace(new RegExp(name, 'gi'), '_'), words)
}

function sayOne(clue: Clue, rng: Rng, used: ReadonlySet<string>): string {
  const { personal, general } = waysToSay(clue)
  if (personal.length > 0 && rng.next() < PERSONAL_CHANCE)
    return rng.pick(personal)
  const fresh = general.filter(words => !used.has(shapeOf(words, clue)))
  return rng.pick(fresh.length > 0 ? fresh : general)
}

/** Puts every clue into the family's words, without saying two of them the same way when it can help it. */
export function sayClues(clues: readonly Clue[], rng: Rng): SpokenClue[] {
  const used = new Set<string>()
  return clues.map((clue) => {
    const words = sayOne(clue, rng, used)
    used.add(shapeOf(words, clue))
    return { ...clue, words }
  })
}
