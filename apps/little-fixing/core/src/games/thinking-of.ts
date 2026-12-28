import type { Rng } from '@ld/utils/random/rng'
import type { Save, Village } from '../rules/types'

/** What am I thinking of? Somebody has one of the things you made in mind, and says one thing about it at a time. */

export type ClueKind = 'where' | 'plastic' | 'pieces' | 'who' | 'letter'
/** The last of them all but tells you, so nobody is ever stuck. */
const LAST: ClueKind = 'letter'
const FIRST: readonly ClueKind[] = ['where', 'plastic', 'pieces', 'who']

export interface Round {
  /** What it is, by part. */
  answer: string
  /** What there is to choose from, with the answer somewhere in it. */
  options: string[]
  clues: ClueKind[]
}

export const ROUNDS = 3
const OPTIONS = 6

type Fact = (village: Village, id: string) => string
const part = (village: Village, id: string) => village.parts.find(one => one.id === id)!
/** What each clue comes down to, to see which of the others it is also true of. */
export const FACTS: Record<ClueKind, Fact> = {
  where: (village, id) => part(village, id).area,
  plastic: (village, id) => part(village, id).plastic,
  pieces: (village, id) => (part(village, id).pieces ?? 1) > 1 ? 'some' : 'one',
  who: (village, id) => part(village, id).who,
  letter: (village, id) => part(village, id).name.replace(/^The /, '')[0]!,
}

/**
 * An evening’s worth, out of the sixty you have mended. A clue that is true of all six says nothing, so it is left out, and
 * the one that rules out the fewest comes first.
 */
export function thinkOf(village: Village, save: Pick<Save, 'fitted'>, dice: Rng): Round[] {
  const mended = dice.shuffle(village.parts.filter(({ id }) => save.fitted[id]).map(({ id }) => id))
  const rounds = Math.min(ROUNDS, Math.floor(mended.length / OPTIONS))
  return Array.from({ length: rounds }, (_, round) => {
    const options = mended.slice(round * OPTIONS, (round + 1) * OPTIONS)
    const answer = dice.pick(options)
    const alike = (clue: ClueKind) => options.filter(id => FACTS[clue](village, id) === FACTS[clue](village, answer)).length
    const clues = FIRST.filter(clue => alike(clue) < OPTIONS).sort((one, other) => alike(other) - alike(one))
    return { answer, options, clues: [...clues, LAST] }
  })
}
