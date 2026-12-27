import type { Save, Who } from '../../rules/types'
import type { Beat } from './beats'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import { beatAndChoices } from './beats'
import rules from './trees.json'

/**
 * Waking the Trees: three apple trees asleep in the snow, and a beat for each. Fitz taps it, and you tap it back, or point at
 * which of three you heard. Two goes a tree, and one that does not wake is having a lie-in.
 */

export * from './beats'

export type TreeId = 'slack-ma-girdle' | 'peasgoods-nonsuch' | 'catshead' | 'pigs-snout' | 'ten-commandments' | 'hoary-morning' | 'sops-in-wine' | 'knobby-russet' | 'bramley'

export interface Tree {
  id: TreeId
  /** Whose it is. */
  who: Who
  beat: Beat
  /** The beat and two others, in the order they are shown. */
  choices: Beat[]
}

/** Everybody’s, in tubs, and then Joyce’s, which has been in the ground for a hundred and four years. */
export const TREES = [...rules.tubs, rules.old] as readonly Pick<Tree, 'id' | 'who'>[]

/** Once everybody has brought theirs, it is round to the first again. */
export const YEARS_BEFORE_AGAIN = rules.tubs.length / rules.tubsEachYear

/** Goes at each tree before it is left to sleep. */
export const GOES = rules.goes

/** This year’s three: two that somebody has brought in a tub, and the old one last. */
export function treesFor(save: Pick<Save, 'seed' | 'day'>): Tree[] {
  // Shuffled as if for the first year, so that every year is the next two along.
  const tubs = bigDayDice({ seed: save.seed, day: 1 }, 'waking-the-trees').shuffle(rules.tubs)
  const from = (yearOf(save.day) - 1) % YEARS_BEFORE_AGAIN * rules.tubsEachYear
  return [...tubs.slice(from, from + rules.tubsEachYear), rules.old].map((tree, index) => {
    const { knocks, waits } = rules.beats[index]!
    return { ...tree, ...beatAndChoices(bigDayDice(save, 'waking-the-trees', `beat-${index}`), knocks, waits as [number, number]) } as Tree
  })
}

/** What happens each time everybody makes a noise at once, from however many there are: a different few each year. */
export function noisesFor(save: Pick<Save, 'seed' | 'day'>, count: number): number[] {
  return bigDayDice(save, 'waking-the-trees', 'noises').shuffle(Array.from({ length: count }, (_, index) => index)).slice(0, rules.noises)
}

const ends = rules.ends as [string, number][]

/** How the evening went, from how many of the three you woke. */
export const howItWent = (awake: number): string => ends.find(([, atLeast]) => awake >= atLeast)![0]

/** How each tree has come out so far, in the order you came to them: `awake lies-in`. */
export type Settled = 'awake' | 'lies-in'
export const asBookmark = (settled: readonly Settled[]): string => settled.join(' ')
/** And read back. Anything else is three trees asleep. */
export function fromBookmark(bookmark = ''): Settled[] {
  const settled = bookmark.split(' ').filter((word): word is Settled => word === 'awake' || word === 'lies-in')
  return settled.length <= rules.beats.length && asBookmark(settled) === bookmark ? settled : []
}
