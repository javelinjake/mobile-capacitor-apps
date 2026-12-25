import type { GearId, PlasticId, Village } from '../rules/types'
import { find } from '../rules/items'
import { partsOf, villages } from '../rules/villages'

/** The five kinds of player in the spec's table, and one who came along since. */

export interface Kind {
  name: string
  /** The parts they are after, or everybody's. Somebody who asks for something else first still gets it. */
  parts: 'all' | 'story'
  /** What they never buy. */
  without: GearId[]
  takesTram: boolean
  /** Goes down the line on the railcar, and does not stop until everybody there is happy as well. */
  travels: boolean
  /** What they print a job in: the plastic that suits it, or always one that does not. */
  picks: 'right' | 'wrong'
  /** Looks into everything broken they can get to, and never waits to be asked. */
  finds: boolean
}

const everything: Kind = { name: 'Does everything', parts: 'all', without: [], takesTram: true, travels: false, picks: 'right', finds: false }

export const KINDS: Kind[] = [
  everything,
  { ...everything, name: 'Only the parts the story needs', parts: 'story' },
  { ...everything, name: 'Never buys the travelling printer', without: ['travelling-printer'] },
  { ...everything, name: 'No bike, never takes the tram', without: ['bike'], takesTram: false },
  { ...everything, name: 'No backpack, bike, tram or travelling printer', without: ['backpack', 'bike', 'travelling-printer'], takesTram: false },
]

/** The spec's five all stay at home, where the spec's numbers come from. This one goes everywhere the railcar does. */
export const GOES_DOWN_THE_LINE: Kind = { ...everything, name: 'Does everything, down the line as well', travels: true }

/** Takes on everything they can find, the minute they can get to it, and goes everywhere there is. Nobody finishes sooner. */
export const LOOKS_INTO_EVERYTHING: Kind = { ...GOES_DOWN_THE_LINE, name: 'Looks into everything', finds: true }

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
export function partsFor(village: Village, { parts, travels }: Kind): Set<string> {
  return parts === 'story' ? storyParts(village) : new Set([...village.parts.map(({ id }) => id), ...travels ? villages.flatMap(partsOf) : []])
}

/** What this player prints a job in. Somebody who is always wrong gives everything the first plastic that does not suit. */
export function plasticFor(village: Village, { picks }: Kind, partId: string): PlasticId {
  const { plastic } = find(village, partId)
  return picks === 'right' ? plastic : village.plastics.find(({ id }) => id !== plastic)!.id
}
