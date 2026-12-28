import type { GearId, PlasticId, Village } from '../rules/types'
import { houseParts } from '../rules/house'
import { find } from '../rules/items'
import { partsOf, villages } from '../rules/villages'
import { chapterStories } from '../story/chapters'

/** The five kinds of player in the spec's table, and the ones who came along since. */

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
  /** Looks into everything broken they can get to, and never waits to be asked. The others wait, except in their own house, where nobody asks. */
  finds: boolean
  /** How they are at the bench: always right, whatever happens to come out, or whichever button gets it over with. */
  bench: 'neat' | 'careless' | 'lazy'
  /** How they lay out a box: as well as it goes, as it comes and with something for the stall in the corners, with “Fill it for me”, or not at all. */
  plates: 'well' | 'lazy' | 'filled' | 'none'
  /** Does half of the boxes that come, or two a week, on a Monday and a Thursday, and lets the rest go by. Everybody else does all of them. */
  boxes?: 'half' | 'two a week'
  /** Orders filament by van the day before, once Pat has told them how. */
  ordersAhead: boolean
  /** Does every side quest, and always gives the first of the two answers, or always the second. Nobody else does any. */
  quests?: 'first' | 'second'
  /** Along the beach some mornings, and to Dov’s tubs with what they pick up. */
  goesToTheBeach: boolean
  /** Has today's go on each game on the pier, before going home. */
  hasAGo: boolean
  /** Buys the third bay, and a printer for every space there is, whether or not there is anything to put on it. */
  buysEveryPrinter?: boolean
  /** Takes home whatever is on the kerb, and has it in bits. Nobody else goes near it. */
  takesThingsApart?: true
  /** Does what people ask, and nothing else at all: no boxes, no stall, no big days. */
  onlyRepairs?: true
  /** Stays on after the ending, and sees every chapter there is through to the end. */
  followsChapters?: true
  /** Stays on after the ending, and builds everything on the board in the post office. */
  buildsPlans?: true
  /** Stays on after the ending, and sends a printer to everywhere that writes, when there is the money for one. */
  sendsPrinters?: true
  /** Sees to whatever small thing there is from January to March. */
  seesToSmallThings?: true
  /** Makes everybody the thing they would love, once there is a drawing of it, and sees to every card on the notice board. */
  givesThings?: true
  /** Stays until there is nothing left to fill in, however long that is. */
  fillsTheBook?: true
}

const everything: Kind = { name: 'Does everything', parts: 'all', without: [], takesTram: true, travels: false, picks: 'right', finds: false, bench: 'neat', plates: 'well', ordersAhead: false, goesToTheBeach: false, hasAGo: false }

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

/** Does everything, and leaves the bench to luck: a loose one here, a nest there, now and then a neat one. */
export const CARELESS: Kind = { ...everything, name: 'Careless at the bench', bench: 'careless' }

/** Does everything, settles for whatever the page opened on, and has every plate filled for them. */
export const LAZY: Kind = { ...everything, name: 'Always takes the lazy way out', bench: 'lazy', plates: 'filled' }

/** Lays every box out by hand, and never turns anything over. */
export const LAYS_AS_IT_COMES: Kind = { ...everything, name: 'Lays plates out as they come', plates: 'lazy' }

/** Presses “Fill it for me”, every time. */
export const FILL_IT_FOR_ME: Kind = { ...everything, name: 'Fill it for me', plates: 'filled' }

/** Mends everything, sells on the stall, and never prints a thing that anybody orders. */
export const IGNORES_BOXES: Kind = { ...everything, name: 'Ignores boxes altogether', plates: 'none' }

/** Mends whatever anybody asks for, and that is all. What the repairs pay is all there is to live on. */
export const ONLY_REPAIRS: Kind = { ...IGNORES_BOXES, name: 'Only does repairs', onlyRepairs: true }

/** Does half of the boxes, and would like one of everything there is to buy. */
export const HALF_THE_BOXES: Kind = { ...everything, name: 'Half the boxes, buys everything', boxes: 'half', buysEveryPrinter: true }

/** Buys every printer there is room for, the day there is the money. For seeing whether the last of them has anything to do. */
export const BUYS_EVERY_PRINTER: Kind = { ...everything, name: 'Buys every printer', buysEveryPrinter: true }

/** The same, pressing “Fill it for me”, so there are more plates to find a printer for. */
export const BUYS_AND_FILLS: Kind = { ...BUYS_EVERY_PRINTER, name: 'Buys every printer, fill it for me', plates: 'filled' }

/** Never goes out for a spool that could be on the step in the morning. */
export const ORDERS_THE_NIGHT_BEFORE: Kind = { ...everything, name: 'Orders filament the night before', ordersAhead: true }

/** Never misses a kerb day. */
export const TAKES_THINGS_APART: Kind = { ...everything, name: 'Takes things apart on kerb day', takesThingsApart: true }

/** Goes to everything there is to come by a drawing or a finish from, and gives nearly all of it away. */
export const GIVES_THINGS_AWAY: Kind = { ...everything, name: 'Gives everybody presents', takesThingsApart: true, goesToTheBeach: true, hasAGo: true, givesThings: true }

/** Everything, and every side quest as well: one who always gives the first answer, and one who always gives the second. */
export const DOES_EVERY_QUEST: Kind[] = [
  { ...everything, name: 'Every side quest, first answer', quests: 'first' },
  { ...everything, name: 'Every side quest, second answer', quests: 'second' },
]

/** Does everything, and goes along the beach some mornings on the way to it. */
export const GOES_TO_THE_BEACH: Kind = { ...everything, name: 'Goes to the beach some mornings', goesToTheBeach: true }

/** Does everything, and never lets a free go on the pier go by. */
export const HAS_A_GO: Kind = { ...everything, name: 'Has a go on the pier every day', hasAGo: true }

/** Does everything, and never once picks the right plastic. For testing that being wrong blocks nobody. */
export const ALWAYS_WRONG: Kind = { ...everything, name: 'Always picks the wrong plastic', picks: 'wrong' }

/** Everything, and then whatever comes after the ending. */
export const STAYS_FOR_MORE: Kind = { ...everything, name: 'Stays for the next chapter', followsChapters: true }

/** Everything, and then all twelve of the village plans. */
export const BUILDS_THE_PLANS: Kind = { ...everything, name: 'Builds all twelve village plans', buildsPlans: true }

/** The same, for somebody who does two boxes a week and lives mostly on the repairs and the stall. */
export const BUILDS_THEM_SLOWLY: Kind = { ...BUILDS_THE_PLANS, name: 'Builds the plans on two boxes a week', boxes: 'two a week' }

/** Everything there is, for as long as there is any of it: the villages, the favours, the beach, the pier, the kerb, the board, the next chapter and the plans. */
export const DOES_THE_LOT: Kind = { ...GIVES_THINGS_AWAY, name: 'Does the lot', travels: true, quests: 'first', followsChapters: true, buildsPlans: true, sendsPrinters: true, seesToSmallThings: true }

/** Everything there is, for as long as it takes. One of them always gives the first answer to a side quest, and one always the second. */
export const FILLS_THE_BOOK: Kind[] = (['first', 'second'] as const).map((quests): Kind => ({
  ...GOES_DOWN_THE_LINE,
  name: `Fills in the book, ${quests} answers`,
  finds: true,
  quests,
  goesToTheBeach: true,
  hasAGo: true,
  takesThingsApart: true,
  followsChapters: true,
  buildsPlans: true,
  sendsPrinters: true,
  seesToSmallThings: true,
  givesThings: true,
  fillsTheBook: true,
}))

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

/** Every job that came with a chapter. */
export const chapterJobs = (village: Village): string[] => village.extras.filter(({ set }) => set !== undefined && Object.hasOwn(chapterStories, set)).map(({ id }) => id)

/** The parts this player is after: the 60, the rest of their own house, and what is down the line for somebody who goes. */
export function partsFor(village: Village, { parts, travels, followsChapters }: Kind): Set<string> {
  return parts === 'story' ? storyParts(village) : new Set([...[...village.parts, ...houseParts(village)].map(({ id }) => id), ...travels ? villages.flatMap(partsOf) : [], ...followsChapters ? chapterJobs(village) : []])
}

/** What this player prints a job in. Somebody who is always wrong gives everything the first plastic that does not suit. */
export function plasticFor(village: Village, { picks }: Kind, partId: string): PlasticId {
  const { plastic } = find(village, partId)
  return picks === 'right' ? plastic : village.plastics.find(({ id }) => id !== plastic)!.id
}
