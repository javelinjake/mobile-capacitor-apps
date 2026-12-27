import type { wakingGame } from '@ld/little-fixing-core'
import type { TreeState } from '@/world/art/big-days/waking-the-trees/orchard'
import { beaWords, fitzWords, wakingGame as game, NOISES, QUIET, treeWords } from '@ld/little-fixing-core'

/** What the page of Waking the Trees says itself. What people say about the trees is in `core/src/story/big-days/waking-the-trees-game.ts`. */

type Tree = wakingGame.Tree
type Beat = wakingGame.Beat

export const TITLE = 'Waking the Trees'
export const WHICH = 'Knock it back, or choose the one you heard.'
export const LISTEN = 'Sh. Listen.'

/** “knock-knock, knock”: a beat, to somebody who is reading it or having it read to them. */
export const inKnocks = (beat: Beat): string => game.groupsOf(beat).map(count => Array.from({ length: count }, () => 'knock').join('-')).join(', ')

export const bringsWords = ({ id, who }: Tree) => `${who}: ${treeWords[id].brings}`
export const wakesWords = ({ id }: Tree) => treeWords[id].wakes
export const liesInWords = ({ id, who }: Tree) => `${who}: ${treeWords[id].liesIn}`
export const fitzSays = (what: keyof typeof fitzWords) => `Fitz: ${fitzWords[what]}`
export const BEA_SAYS = `Bea: ${beaWords}`
export const soMany = (knocks: number, all: number) => `${knocks} of ${all}`

/** How they are all getting on. */
export function treesWords(states: readonly TreeState[]): string {
  const count = (state: TreeState) => states.filter(one => one === state).length
  const [awake, lying, left] = [count('awake'), count('lies-in'), count('asleep')]
  return [`${awake} awake`, ...lying > 0 ? [`${lying} having a lie-in`] : [], ...left > 0 ? [`${left} to go`] : []].join(', ')
}

const longer = (one: string, other: string) => other.length > one.length ? other : one
/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = [
  ...game.TREES.flatMap(tree => [bringsWords(tree as Tree), wakesWords(tree as Tree), liesInWords(tree as Tree)]),
  ...(Object.keys(fitzWords) as (keyof typeof fitzWords)[]).map(fitzSays),
  BEA_SAYS,
  ...NOISES,
  QUIET,
].reduce(longer)

const HOW: Record<TreeState, string> = { 'asleep': 'fast asleep, with snow on it and its eyes shut', 'awake': 'awake, with its eyes open and its lantern lit', 'lies-in': 'still asleep, with a blanket of snow, having a lie-in' }

/** What there is to see, and the beat once Fitz has tapped it, for somebody who cannot see or cannot hear. */
export function pictureWords(tree: Tree, state: TreeState, heard: Beat | null, others: number): string {
  const beat = heard ? ` Fitz has tapped ${inKnocks(heard)}.` : ''
  return `Night, and snow. ${treeWords[tree.id].name} is ${HOW[state]}. You and ${others} others are stood round it, with things to bang.${beat}`
}
