import type { GearId, PlasticId, Village } from '../rules/types'
import { find } from '../rules/items'

/** The five kinds of player in the spec's table, and the ones who came along since. */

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
  /** How they are at the bench: always right, whatever happens to come out, or whichever button gets it over with. */
  bench: 'neat' | 'careless' | 'lazy'
  /** How they lay out a box: as well as it goes, as it comes and with something for the stall in the corners, with “Fill it for me”, or not at all. */
  plates: 'well' | 'lazy' | 'filled' | 'none'
  /** Orders filament by van the day before, once Pat has told them how. */
  ordersAhead: boolean
  /** Buys the third bay, and a printer for every space there is, whether or not there is anything to put on it. */
  buysEveryPrinter?: boolean
}

const everything: Kind = { name: 'Does everything', parts: 'all', without: [], takesTram: true, picks: 'right', finds: false, bench: 'neat', plates: 'well', ordersAhead: false }

export const KINDS: Kind[] = [
  everything,
  { ...everything, name: 'Only the parts the story needs', parts: 'story' },
  { ...everything, name: 'Never buys the travelling printer', without: ['travelling-printer'] },
  { ...everything, name: 'No bike, never takes the tram', without: ['bike'], takesTram: false },
  { ...everything, name: 'No backpack, bike, tram or travelling printer', without: ['backpack', 'bike', 'travelling-printer'], takesTram: false },
]

/** Takes on everything they can find, the minute they can get to it. Nobody gets to the end sooner. */
export const LOOKS_INTO_EVERYTHING: Kind = { ...everything, name: 'Looks into everything', finds: true }

/** Does everything, and leaves the bench to luck: a loose one here, a nest there, now and then a neat one. */
export const CARELESS: Kind = { ...everything, name: 'Careless at the bench', bench: 'careless' }

/** Does everything, and settles for whatever the page opened on. */
export const LAZY: Kind = { ...everything, name: 'Always takes the lazy way out', bench: 'lazy' }

/** Lays every box out by hand, and never turns anything over. */
export const LAYS_AS_IT_COMES: Kind = { ...everything, name: 'Lays plates out as they come', plates: 'lazy' }

/** Presses “Fill it for me”, every time. */
export const FILL_IT_FOR_ME: Kind = { ...everything, name: 'Fill it for me', plates: 'filled' }

/** Mends everything, sells on the stall, and never prints a thing that anybody orders. */
export const IGNORES_BOXES: Kind = { ...everything, name: 'Ignores boxes altogether', plates: 'none' }

/** Buys every printer there is room for, the day there is the money. For seeing whether the last of them has anything to do. */
export const BUYS_EVERY_PRINTER: Kind = { ...everything, name: 'Buys every printer', buysEveryPrinter: true }

/** Never goes out for a spool that could be on the step in the morning. */
export const ORDERS_THE_NIGHT_BEFORE: Kind = { ...everything, name: 'Orders filament the night before', ordersAhead: true }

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
