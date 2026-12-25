import type { GearId, PlasticId, Village } from '../rules/types'
import { find } from '../rules/items'

/** The five kinds of player in the spec's table, and one who came along since. */

export interface Kind {
  name: string
  /** The parts they are after, or everybody's. Somebody who asks for something else first still gets it. */
  parts: 'all' | 'story'
  /** What they never buy. */
  without: GearId[]
  takesTram: boolean
  /** What they print a job in: the plastic that suits it, or always one that does not. */
  picks: 'right' | 'wrong'
  /** Looks into everything broken they can get to, and never waits to be asked. */
  finds: boolean
  /** Does every side quest, and always gives the first of the two answers, or always the second. Nobody else does any. */
  quests?: 'first' | 'second'
}

const everything: Kind = { name: 'Does everything', parts: 'all', without: [], takesTram: true, picks: 'right', finds: false }

export const KINDS: Kind[] = [
  everything,
  { ...everything, name: 'Only the parts the story needs', parts: 'story' },
  { ...everything, name: 'Never buys the travelling printer', without: ['travelling-printer'] },
  { ...everything, name: 'No bike, never takes the tram', without: ['bike'], takesTram: false },
  { ...everything, name: 'No backpack, bike, tram or travelling printer', without: ['backpack', 'bike', 'travelling-printer'], takesTram: false },
]

/** Takes on everything they can find, the minute they can get to it. Nobody gets to the end sooner. */
export const LOOKS_INTO_EVERYTHING: Kind = { ...everything, name: 'Looks into everything', finds: true }

/** Everything, and every side quest as well: one who always gives the first answer, and one who always gives the second. */
export const DOES_EVERY_QUEST: Kind[] = [
  { ...everything, name: 'Every side quest, first answer', quests: 'first' },
  { ...everything, name: 'Every side quest, second answer', quests: 'second' },
]

/** Does everything, and never once picks the right plastic. For testing that being wrong blocks nobody. */
export const ALWAYS_WRONG: Kind = { ...everything, name: 'Always picks the wrong plastic', picks: 'wrong' }

/** The ending, and everything it waits for. Not the same as everything anybody has to do to get there: see `whoAsks`. */
export function storyParts(village: Village): Set<string> {
  const needed = new Set<string>()
  const add = (id: string) => {
    if (needed.has(id))
      return
    needed.add(id)
    for (const other of find(village, id).needs)
      add(other)
  }
  add('lens-gear')
  return needed
}

/** The parts this player is after. */
export function partsFor(village: Village, { parts }: Kind): Set<string> {
  return parts === 'story' ? storyParts(village) : new Set(village.parts.map(({ id }) => id))
}

/** What this player prints a job in. Somebody who is always wrong gives everything the first plastic that does not suit. */
export function plasticFor(village: Village, { picks }: Kind, partId: string): PlasticId {
  const { plastic } = find(village, partId)
  return picks === 'right' ? plastic : village.plastics.find(({ id }) => id !== plastic)!.id
}
