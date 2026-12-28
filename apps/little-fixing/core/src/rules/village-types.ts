import type { Month } from './calendar'
import type { AreaId, Block, FinishId, NearbyId, PlaceId, PlasticId, Who } from './id-types'
import type { Part } from './part-types'
import type { Quests } from './quests'
import type { Weather } from './weather'

/** The village as it is written down, the same in every game: what there is to buy, what everything costs and the numbers that set the pace. */

/** Made only to sell: cable clips, plant pots, dragon eggs and the like. Nobody's job, and always in demand. */
export interface Everyday {
  id: string
  name: string
  plastic: PlasticId
  minutes: number
  sells: number
  block: Block
}

/** Something with nobody waiting for it: you know how it is made, because you took one apart, or were given the drawing. */
export type Design = Everyday

/** The one thing somebody would love, and what they would have it in, when that matters to them. */
export interface Wish {
  design: string
  in?: FinishId
}

/** Who would love what, and what comes of giving so many of them. From `designs.json`. */
export interface Presents {
  wants: Partial<Record<Who, Wish>>
  thanks: { given: number, reward: string }[]
  /** How many more people stop at the stall, once it has bunting. */
  buntingBrings: number
}

export type GearId = 'small-printer' | 'large-printer' | 'travelling-printer' | 'backpack' | 'bike'
export type Seller = 'Pat' | 'Dov'

/** Something you buy once, except the small printer, which costs more each time. */
export interface Gear {
  id: GearId
  name: string
  costs: number
  soldBy: Seller
  /** What it does, in a few words. In `village.json`, `{carries}` is where the number out of `rules.carrying` goes. */
  goodFor: string
  /** The part that puts it on sale. */
  needs?: string
}

/** One month's light, in minutes since midnight: gold in the morning, then plain, orange, rose with the lamps lit, and blue. */
export interface Daylight {
  /** Only in the months when it is still dark at seven. In the others the sun is up before you are. */
  firstLight?: number
  goldUntil: number
  orangeFrom: number
  roseFrom: number
  blueFrom: number
}

/**
 * The numbers that set the pace: how many, how often and how soon. Prices and print times are with the thing they belong
 * to. Times of day are minutes since midnight, so 420 is 7am, and anything that is a share of something is out of 100.
 * A rule that is handed the village reads them from there. The few that are not use the `rules` that `village.ts` gives.
 */
export interface Rules {
  /** What you have on the first morning. */
  start: { cash: number, canCarry: number, spools: Record<PlasticId, number> }
  /** `quietFrom` is when Bex goes home, and when a printer with hard feet has to stop. `nodOff` is 1am, as 1,500. */
  day: { starts: number, bedtime: number, quietFrom: number, nodOff: number, /** The last of the first days that are sure to be dry. */ dryUntil: number, /** Nights in a row, when nobody needs anything. */ longestSleepIn: number }
  /** Mornings between one thing being fitted for somebody and the next thing they ask for: anywhere from the one to the other. */
  asking: { fewestMornings: number, mostMornings: number }
  /** A print in the wrong plastic gives way after this many days: anywhere from the one to the other. */
  plastic: { printsInASpool: number, printsForABigPart: number, wrongOneCracksFrom: number, wrongOneCracksBy: number }
  /** How many things you can carry with each of these, and how many pieces of the lens gear go in a bag at once. */
  carrying: Partial<Record<GearId, number>> & { lensPieces: number }
  /** Each small printer is this much dearer than the last. `travellingTakes` is 150 for half as long again. */
  printers: {
    nextSmallOneDearerBy: number
    travellingTakes: number
    /** Village minutes. */
    travellingLongest: number
    /** Squares along each side of a plate. A small one is bigger once the works are finished. */
    plates: { small: number, large: number, smallWithReward: number }
  }
  boxes: {
    /** Of a morning, and one more once this many of the sixty are fitted. */
    aDay: number
    secondFromParts: number
    /** More a day once the ticket machine works, and more on a Friday once the market is lit. */
    withVisitors: number
    onMarketDay: number
    /** No more come while this many are waiting, so they never pile up. */
    bookHolds: number
    /** How many things are in the first box there ever is, and the next few. */
    first: number[]
    /** And in one after that. With this many parts fitted and a large printer to put them on, so many out of a hundred are large, in one of these plastics, with only so many kinds of thing in them and several of each. */
    small: { fewest: number, most: number }
    large: { fromParts: number, outOfAHundred: number, fewest: number, most: number, fewestKinds: number, mostKinds: number, plastics: PlasticId[] }
    /** Goes at drawing one that is worth packing well, before a morning does without. */
    mostDraws: number
    /** How many people there are to order one, so that nobody has two in the book at once. */
    senders: number
    /** Village minutes to tape one up. */
    boxingTakes: number
  }
  /**
   * `sells` is the most in one evening. `early` is for a Saturday with a big day in the evening. `step` is Pat’s, for as long
   * as there is nowhere on the pier: when it starts, and when you hear about it. `watchers` is how many more people stop and
   * buy something when you show somebody how it works.
   */
  stall: { opens: number, closes: number, early: { opens: number, closes: number }, step: { fromDay: number, toldFrom: number }, sells: number, fewestToTalk: number, mostToTalk: number, knocksOff: number, watchers: number }
  /** The notice board: when it goes up, how many cards it takes, and how long one stays there. The rest is out of 100. */
  board: { fromDay: number, holds: number, aDay: number, onAThursday: number, staysFor: number, fewest: number, most: number, somethingSpecial: number, finishEvery: number, paysMore: number, paysMoreForAFinish: number }
  /** How many printers bring Dev, how many parts bring Marta, and what the old patterns take off a print to sell. */
  helpers: { devAtPrinters: number, martaAtParts: number, patternsSave: number }
  /** What the sky does, out of 100, by month. What is not there never happens in that month. */
  weather: Record<Month, Partial<Record<Weather, number>>>
  /** When the light changes, by month. */
  daylight: Record<Month, Daylight>
  /** Things fitted in a plastic before the handheld can be printed in it. */
  shells: { partsForOne: number }
  /** Filament by van. `percentOff` is off what a spool costs over the counter. An order before `vanGoes` comes the next morning, or the same evening once it comes by cable car. */
  deliveries: { fromDay: number, spoolsGoIn: number, mostSpools: number, percentOff: number, vanCosts: number, /** Minutes since midnight. */ vanGoes: number }
  /** One spool in every so many over a counter is free. */
  stamps: { freeSpoolEvery: number }
  /** What a spool in a finish does, and how much more, out of 100, a thing in one sells for. */
  finishes: { printsInASpool: number, dearerBy: number }
}

/** A finish as it is sold. */
export interface Finish {
  id: FinishId
  name: string
  /** A spool of it, by van. Nothing here for one that nobody sells. */
  costs?: number
  /** What it is like, in a few words. */
  inShort: string
}

export interface Village {
  areas: { id: NearbyId, name: string }[]
  /** Smallest first. */
  places: { id: PlaceId, name: string, costs: number, printers: number, /** The area that has to be open. */ area: AreaId }[]
  /** `inShort` is what fits on a button. */
  plastics: { id: PlasticId, costs: number, soldBy: Seller, goodFor: string, inShort: string }[]
  finishes: Finish[]
  gear: Gear[]
  everyday: Everyday[]
  /** What you can learn to print for no job at all: which of them you know is `designs` in the save. */
  designs: Design[]
  presents: Presents
  rules: Rules
  /** The sixty, in the order of the hooks on your pegboard. The ending waits for some of these and for nothing else. */
  parts: Part[]
  /** Everything else there is to mend or make. Each set has a file of its own in `rules/parts`. */
  extras: Part[]
  /** What people would like that nobody needs, from `quests.json`. */
  quests: Quests
}
