import type { LookId } from '../jars/jars'
import type { FounderId } from './founders'
import { DAY, FAMILY, LONGEST_IN_THE_FRIDGE } from '../numbers'
import { howFar, townById, townName } from '../towns/towns'
import { numberWord, ordinalWord, startSentence } from '../words/times'
import { belongingTo, founderById } from './founders'

/** One jar in a family tree, as anybody in the family may see it. There is nothing here about who keeps him. */
export interface Relative {
  id: string
  parent: string | null
  /** Splits since the founder, who is 0. */
  generation: number
  /** Only on the one it all goes back to, who the game made up. */
  founder?: FounderId
  /** Null when whoever kept him has deleted him, or his name has been hidden. */
  name: string | null
  born: number
  town: string | null
  look: LookId
  living: boolean
  isMine: boolean
}

/**
 * When he stops counting as living, if nobody feeds him before then: a fortnight after his last feed, or a fortnight
 * after the longest the fridge can keep him. He isn't dead, and nothing says he is. He is only left out of the count.
 */
export function livingUntil({ lastFedAt, fridgeSince }: { lastFedAt: number, fridgeSince?: number }): number {
  return fridgeSince === undefined ? lastFedAt + FAMILY.livingFor : Math.max(lastFedAt, fridgeSince + LONGEST_IN_THE_FRIDGE) + FAMILY.livingFor
}

export const SOMEONE = 'Someone'

/** What is written under a jar in the tree. */
export function labelOf(relative: Relative): { name: string, under: string } {
  if (relative.founder) {
    const founder = founderById(relative.founder)
    return { name: founder.owner, under: townName(founder.town) }
  }
  return { name: relative.name ?? SOMEONE, under: relative.isMine ? 'You' : townName(relative.town) }
}

/** "Fifth generation". */
export const generationWords = (generation: number) => generation === 0 ? 'Where it all began' : `${startSentence(ordinalWord(generation))} generation`

/** "Started by Moira in Leeds, 2026", the line under his name on Home. */
export function startedBy(founder: FounderId): string {
  const { owner, town, since } = founderById(founder)
  return `Started by ${owner} in ${townName(town)}, ${since}`
}

/** "It’s been going since Moira’s, five splits ago." `generation` is the new piece's own. */
export function beenGoingSince(founder: FounderId, generation: number): string {
  const { owner, town } = founderById(founder)
  if (generation <= 1)
    return `It’s straight from ${belongingTo(owner)}, in ${townName(town)}.`
  return `It’s been going since ${belongingTo(owner)}, ${numberWord(generation)} splits ago.`
}

export interface FamilyFacts { towns: number, oldestDays: number | null, furthest: string | null }

/** What there is to say about a family: how many towns, how old, and how far from where it began. The living only. */
export function factsAbout(relatives: readonly Relative[], now: number): FamilyFacts {
  const living = relatives.filter(relative => relative.living)
  const towns = [...new Set(living.flatMap(({ town }) => townById(town) ?? []))]
  const founder = relatives.find(relative => relative.founder)?.founder
  const home = founder && townById(founderById(founder).town)
  const byDistance = home ? towns.map(town => ({ town, far: howFar(home, town) })).filter(({ far }) => far > 0).sort((a, b) => b.far - a.far || a.town.name.localeCompare(b.town.name)) : []
  const oldest = Math.min(...living.map(({ born }) => born))
  return {
    towns: towns.length,
    oldestDays: living.length > 0 ? Math.max(0, Math.floor((now - oldest) / DAY)) : null,
    furthest: byDistance[0]?.town.name ?? null,
  }
}

/** The two lines under the tree: "41 alive, in 9 towns", "The oldest is 97 days. The furthest got to Inverness." */
export function sayFacts(living: number, { towns, oldestDays, furthest }: FamilyFacts): { headline: string, more: string } {
  const where = towns === 0 ? '' : towns === 1 ? ', in 1 town' : `, in ${towns} towns`
  const age = oldestDays === null || oldestDays === 0 ? 'Brand new.' : `The oldest is ${oldestDays} ${oldestDays === 1 ? 'day' : 'days'}.`
  return { headline: `${living} alive${where}`, more: furthest ? `${age} The furthest got to ${furthest}.` : age }
}
