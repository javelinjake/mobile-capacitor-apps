import type { Rng } from '@ld/utils/random/rng'
import type { Save, Village } from '../rules/types'

/** What am I thinking of? Somebody has one of the things you made in mind, and says one thing about it at a time. */

export type ClueKind = 'where' | 'plastic' | 'pieces' | 'who' | 'letter'
/** The last of them all but tells you, so nobody is ever stuck. */
const LAST: ClueKind = 'letter'
/** The most telling first. Where it is, you can picture. What it is made of, hardly anybody remembers. */
const FIRST: readonly ClueKind[] = ['where', 'who', 'pieces', 'plastic']

export interface Round {
  /** What it is, by part. */
  answer: string
  /** What there is to choose from, with the answer somewhere in it. */
  options: string[]
  clues: ClueKind[]
}

export const ROUNDS = 3
const OPTIONS = 6
/** How many others are in the same place as the answer, so that hearing where it is narrows it down and does not settle it. */
const BESIDE_IT = 2
/** How many clues there are before the last. */
const BEFORE_THE_LAST = 2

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

const alike = (village: Village, clue: ClueKind, id: string, among: readonly string[]) => among.filter(other => other !== id && FACTS[clue](village, other) === FACTS[clue](village, id))

/** Something to think of, and the five to hide it among: a couple from the same place, which start with another letter, and the rest from anywhere else. */
function hidden(village: Village, pool: readonly string[], dice: Rng) {
  const besideIt = (id: string) => alike(village, 'where', id, pool).filter(other => FACTS.letter(village, other) !== FACTS.letter(village, id))
  const good = pool.filter(id => besideIt(id).length >= BESIDE_IT)
  const answer = dice.pick(good.length > 0 ? good : pool)
  const near = besideIt(answer).slice(0, BESIDE_IT)
  const [elsewhere, others] = [true, false].map(isElsewhere => pool.filter(id => id !== answer && !near.includes(id) && (FACTS.where(village, id) !== FACTS.where(village, answer)) === isElsewhere)) as [string[], string[]]
  return { answer, options: dice.shuffle([answer, ...near, ...elsewhere, ...others].slice(0, OPTIONS)) }
}

/** Each rules out somebody who was still in it, and the first leaves you more than one to choose from. */
function cluesTo(village: Village, answer: string, options: readonly string[]): ClueKind[] {
  let left = options.filter(id => id !== answer)
  const clues: ClueKind[] = []
  for (const clue of FIRST) {
    const still = alike(village, clue, answer, left)
    if (clues.length === BEFORE_THE_LAST || still.length === left.length || (clues.length === 0 && still.length === 0))
      continue
    clues.push(clue)
    left = still
  }
  return [...clues, LAST]
}

/** An evening’s worth, out of the sixty you have mended. Nothing comes up twice in one evening. */
export function thinkOf(village: Village, save: Pick<Save, 'fitted'>, dice: Rng): Round[] {
  let pool = dice.shuffle(village.parts.filter(({ id }) => save.fitted[id]).map(({ id }) => id))
  const rounds = Math.min(ROUNDS, Math.floor(pool.length / OPTIONS))
  return Array.from({ length: rounds }, () => {
    const { answer, options } = hidden(village, pool, dice)
    pool = pool.filter(id => !options.includes(id))
    return { answer, options, clues: cluesTo(village, answer, options) }
  })
}
