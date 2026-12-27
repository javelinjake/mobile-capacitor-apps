import type { Tub } from './beach'
import type { BookSoFar } from './book'
import type { Month } from './calendar'
import type { OddSaid } from './odd-cards'
import type { Part } from './part-types'
import type { PlanSoFar } from './plan-list'
import type { Quests } from './quests'
import type { Weather } from './weather'

export type { Part }

/** The shapes the rules work on: the village (fixed, from village.json) and the save (one player's game). */

/** Everywhere you can get to on foot. */
export type NearbyId = 'home' | 'street' | 'harbour' | 'allotments' | 'pier' | 'station' | 'works' | 'observatory' | 'lighthouse'
/** Down the line, by railcar. Each is an area, the room the railcar stops in and the workbench there, all by the one name. */
export type VillageId = 'much-rattling' | 'nether-creak' | 'great-wobbling'
export type AreaId = NearbyId | VillageId
export type PlaceId = 'box-room' | 'garage' | 'shop' | 'works-1' | 'works-2' | 'works-3'
export type PlasticId = 'PLA' | 'PETG' | 'TPU' | 'ASA' | 'Nylon'
/** Whoever lives down the line, a row for each village. */
export type VillagePerson
  = | 'Hilda' | 'Cyril' | 'Bea'
    | 'Perpetua' | 'Osk' | 'Jory'
    | 'Morwenna' | 'Stan' | 'Dot'
export type Who
  = | 'Bex' | 'Len' | 'Pat' | 'Wren' | 'Marta' | 'Dev' | 'Mrs Lall' | 'Sunita' | 'Noor' | 'Mags' | 'Dov' | 'Kit'
    | 'Fitz' | 'Joyce' | 'Arthur' | 'Tomasz' | 'Ines' | 'Olwen' | 'Mr Cole' | 'Ida'
    | VillagePerson
  /** From across the water, and nobody has met them until the end of The Other Light. */
    | 'Merrin'
/** What a print can ask of you besides the plastic: the first layer, how much room it needs, filling the plate, which way up, drawing it, and gears. */
export type SkillId = 'layer' | 'fit' | 'plate' | 'way' | 'shape' | 'gears'
/** A spool with a look of its own. All of them are PLA, so nothing in one ever goes outdoors as a repair. */
export type FinishId = 'silk' | 'wood' | 'glow' | 'beach'
export type Axis = 'length' | 'width' | 'height'
/** Across, along and up, in squares of a printer's plate, lying flat. */
export type Block = [across: number, along: number, up: number]
/** What you can see is wrong with it. The wrong plastic is not one of these: that is read from the plastic. */
export type Mistake = 'too-tight' | 'too-loose' | 'snapped' | 'sticks-out' | 'backwards'
/** How a turn at the bench came out. Fine works and says nothing. A mistake works as well, and shows. */
export type BenchResult = 'neat' | 'fine' | Mistake
/** The things to mend that are not among the sixty. */
export type SetId = 'house' | 'quests' | 'much-rattling' | 'nether-creak' | 'great-wobbling' | 'other-light' | 'away'
/** Which way Great Wobbling is leaning: to whichever side you are on. */
export type Lean = 'left' | 'level' | 'right'
/** Where a travelling printer plugs in. */
export type BenchId = 'harbour' | 'allotments' | 'station' | 'observatory' | VillageId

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
  /** How many things you can carry, once you have one. */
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

export interface Print {
  /** A part, or one of the everyday things. */
  part: string
  plastic: PlasticId
  /** The box it goes in, by id, `stall` for the Saturday box, or `big-day`. Nothing when it is for whoever asked. */
  for?: string
  /** The workbench it is waiting on. Nothing when it is by your own printers. */
  bench?: BenchId
  /** The printer that made it, while it is still lying on it. Nothing once that has started something else, or a print from before the game kept this. */
  printer?: string
  /** What it asked of you at the bench. Not there when it asked nothing. */
  skills?: SkillId[]
  /** Everything it asked of you at the bench was right. */
  isNeat?: true
  /** What went wrong at the bench. It shows once it is fitted. */
  mistake?: Mistake
  /** Printed standing on props, which you peel off as you pick it up. */
  hasProps?: true
  finish?: FinishId
  /** In your own filament from the beach, on a day it came out lumpy. It works the same, and looks it. */
  isLumpy?: true
}

/** A parcel, on its way or on your step. It waits there as long as it takes. */
export interface Delivery {
  id: string
  /** The morning it comes. */
  day: number
  /** The minute of that day, when it is not first thing. */
  minute?: number
  spools: Partial<Record<PlasticId, number>>
  finishes?: Partial<Record<FinishId, number>>
}

/** A card pinned to the notice board. */
export interface Card {
  id: string
  who: Who
  item: string
  count: number
  finish?: FinishId
  /** The day it went up. */
  day: number
  pays: number
  /** Which ending it was written with. */
  note: number
}

/** A mended thing: the day, what in, how many pieces of it, and how it came out. */
export interface Fitted {
  day: number
  plastic: PlasticId
  pieces: number
  isNeat?: true
  mistake?: Mistake
  /** Something from the jar went in, so the wrong plastic will do. The next one to go in starts again without. */
  isSteady?: true
}

/** One thing on a plate: what, whose, where its near left corner is, and the way round it has been turned. */
export interface OnPlate {
  item: string
  /** As it is for a print: a box, the stall, or nothing for whoever asked. */
  for?: string
  x: number
  y: number
  block: Block
}

/** A plateful you have laid out, waiting for a printer. Everything on it is in the one plastic. */
export interface Plate {
  id: string
  /** What it was laid out for. A small one goes on a large printer as well. */
  kind: 'small' | 'large'
  plastic: PlasticId
  /** All of it is in this, off the rack, and all of it is for the stall. It is always PLA. */
  finish?: FinishId
  things: OnPlate[]
}

/** What a printer is making. For a plateful, it says what the first thing is as if that were all, and `plate` has every one. */
export type Job = Print & {
  /** Village minutes. */
  left: number
  takes: number
  plate?: (Pick<OnPlate, 'x' | 'y' | 'block'> & { print: Print })[]
}

export interface Printer {
  id: string
  kind: 'small' | 'large' | 'travelling'
  /** Just bought: its next job has a first layer to see to, unless that is one of the quick ones. */
  isNew?: true
  job: Job | null
}

/** Several things from your pegboard for one person, who wants them all together. It waits as long as it takes. */
export interface Box {
  id: string
  /** All of it is in the one, whatever the things are made in by the time you get to it. */
  plastic: PlasticId
  /** Drawn for the plate of a large printer. */
  isLarge?: true
  /** In the order they were asked for, which is the order the lazy way goes in. */
  pieces: { item: string, price: number, isDone: boolean }[]
  /** The morning it came. */
  day: number
  /** Which of the short notes came with it (`story/orders.ts`). */
  note: number
  /** You packed it as quickly as the good way does. */
  isNeat?: true
}

/** One line of the day's takings. */
export interface Entry {
  what: 'mended' | 'posted' | 'stall' | 'window' | 'card' | 'bought'
  /** What was bought. */
  name?: string
  count: number
  /** Pounds in, or out when it is less than nothing. */
  money: number
}

/** Your answer to a customer on the stall. */
export type Answer = 'ticket' | 'fifth-off' | 'whose' | 'show'

/** The two games on the pier. */
export type GameId = 'hook-a-duck' | 'claw'
/** What came of a go. Nothing is a kind word, and another go tomorrow. */
export type Won = 'duck' | 'egg' | 'finish' | 'card' | 'nothing'
/** The last go you had on one of them. There is no `won` while you still have a try left. */
export interface Go { day: number, tries: number, won?: Won }

/** What you have had to do with one of the big days. */
export interface BigDaySoFar {
  /** The last year you went, and 0 when you never have. */
  year: number
  /** How it went, as its set-up names it: one of its `ends`. */
  went?: string
  /** What place you came, or how many you got right, for a day that has a number. */
  place?: number
  /** What you chose, for a day that has a choice worth remembering. */
  answer?: string
  /** You have started and not finished. What is written down is how it would end if you walked off now. */
  isGoing?: true
  /** There is nothing left to do but hear how it went: the gravy is poured, and the page was never shut. Only while `isGoing`. */
  isOver?: true
  /** Where its page had got to, in shorthand of its own, so that it carries on from there if the app was shut. Only while `isGoing`. */
  bookmark?: string
  /** The last year somebody told you about it. */
  heard?: number
  /** The last day somebody made a point of telling you how it had gone: the day after it, or before the next one. */
  recalled?: number
  /** Everybody who has said the one thing they had to say to you, and the year it was. */
  told?: { year: number, who: Who[] }
  /** What each of them has told you about, in every year there has been, the latest last. It is how nobody says a thing twice while there is something else. */
  said?: Partial<Record<Who, string[]>>
  /** What you printed for it last, and the year it was for. */
  made?: { year: number, item: string }
}

/** The whole state of a game. If it is not in here, it does not survive closing the app. */
export interface Save {
  version: 2
  /** Every surprise in this village comes from this and the day, so opening the app again never changes one. */
  seed: number
  day: number
  /** Since midnight, so 420 is 7am. Runs past 1,440 up to 1am. */
  minute: number
  cash: number
  /** The areas whose way in is mended. Past the high street you need the ticket as well: ask `canGo`. */
  open: AreaId[]
  hasTicket: boolean
  place: PlaceId
  /** In the notebook, not fitted yet. */
  asked: string[]
  measured: string[]
  /** Of those in the notebook, the ones you took on yourself, before anybody asked. */
  found: string[]
  fitted: Record<string, Fitted>
  /** Person to day. */
  lastFitted: Partial<Record<Who, number>>
  /** Fitted in the wrong plastic: the day each one gives way, and the day it went in. A save from before it drooped has no `since`. */
  cracks: { part: string, day: number, since?: number }[]
  printers: Printer[]
  /** Prints left of each plastic. */
  spools: Record<PlasticId, number>
  /** Finished, waiting at the printers or on a workbench. */
  shelf: Print[]
  /** In your hands or on your back: parts to fit, and parcels to post. */
  carrying: Print[]
  canCarry: number
  /** What you have bought, the small printers aside. */
  gear: GearId[]
  /** What people have ordered, a box to each of them, oldest first. */
  boxes: Box[]
  /** The number the next box gets. */
  nextBox: number
  /** Laid out and waiting for a printer, in the order you laid them. */
  plates: Plate[]
  /** In the box for the stall: how many of each. */
  stock: Record<string, number>
  /** What stays in the box when the rest goes out on the stall. */
  keptBack: string[]
  /** A friend of somebody on the stall, whose box comes on Monday. */
  friends: string[]
  /** The day of the last stall, so there is one a week. */
  lastStall: number
  /** Since you got up. */
  today: Entry[]
  /** Story scenes already played, by id. */
  seen: string[]
  /** The small talk you have had out of each of them, by its place in their list: the last thing they said is last. */
  heard: Partial<Record<Who, number[]>>

  /** Neat jobs so far in each skill. A skill that is not there has not come up yet. */
  skills: Partial<Record<SkillId, number>>
  /** What you settled at the bench for a job, until it starts printing. `tall` is how high a plate of pieces came to, in squares. */
  settled: Record<string, Partial<Record<SkillId, BenchResult>> & { tall?: number }>
  /** Filament you ordered, until you open it. */
  deliveries: Delivery[]
  /** Prints left of each finish. */
  finishes: Record<FinishId, number>
  /** On Pat’s card, towards a free spool: `rules/stamp-card.ts`. */
  stamps: number
  /** Side quests you have heard about: how far, since when, and what you chose. `nos` is how many times you have said “Not now”. */
  quests: Record<string, { step: number, day: number, answer?: string, nos?: number }>
  /** Who has had their one present, and the day. */
  presents: Partial<Record<Who, number>>
  /**
   * What you know about presents, and the one under your arm, by what the box calls it. `heard` is whoever has let slip what
   * they would like, and `tried` is what each of them has handed back.
   */
  giving: { underArm: string | null, heard: Who[], tried: Partial<Record<Who, string[]>> }
  /** What you have been given for finishing a set, so it is given once. */
  rewards: string[]
  /** Extra things you know how to print. */
  designs: string[]
  /** What the tide and the pier have given you, and how many of each. */
  finds: Record<string, number>
  /**
   * What you have picked up on the beach today, and the bits in your bag that are still to be sorted. `tubs` is where you
   * have put the ones off the belt so far, while there are some to go. `wound` is how many tens you have made into
   * filament, and `lumpy` how many of the prints left of Beach came out lumpy.
   */
  beach: { day: number, taken: string[], bits: number, tubs?: Tub[], wound?: number, lumpy?: number }
  /** Broken things off the kerb: what you have picked up, and how far you have got with taking them to bits. `rules/kerb.ts`. */
  apart: {
    /** In the order you found them, and whichever of those you are still on your way home with. */
    taken: string[]
    underArm: string[]
    /** What has come off the one on the bench, in the order it came off. */
    off: string[]
    /** All in bits, and you know why. */
    done: string[]
    /** The last day you took something from outside a door, and out of the skip. */
    kerbDay: number
    skipDay: number
    /** Screws and springs in the jar. */
    jar: number
  }
  /** The shelf in your bedroom, left to right. */
  homeShelf: (string | null)[]
  /** What is in Pat’s window, left to right, by what the box calls it. */
  patsWindow: (string | null)[]
  /** Pinned to the notice board. */
  cards: Card[]
  /** How many cards you have ever seen to. */
  cardsDone: number
  /** What you said to each odd one, and when. */
  odd: OddSaid
  /** The big days, by id. What is in one is in `rules/big-day-prints.ts`. */
  bigDays: Record<string, BigDaySoFar>
  /** The picture on your lantern: a hundred thicknesses, row by row. Empty until you draw one. */
  lantern: string
  /** Plans for the village: what you have put in, and the day each was built (`plan-list.ts`). */
  plans: Record<string, PlanSoFar>
  /** Chapters and letters that have come through the door. */
  letters: { id: string, day: number, isRead?: true }[]
  /** What you have posted to somewhere else, by the postcard that will come back about it, and the day it went. */
  posted: { card: string, day: number }[]
  /** The light across the water: the letters of its flashes you know by now, and what you said back to each thing it said. */
  flashes: { letters: string, said: Partial<Record<string, { day: number, answer: string }>> }
  /** The puzzle of the day: how many ever, and which: the first day and the last of each run of them, counted as `daily/dates.ts` does. */
  daily: { count: number, done: [first: number, last: number][] }
  /** The page that adds it all up, and the morning everybody came round about it. */
  book: BookSoFar
  /** The last go you had on each game on the pier, so there is one a day. */
  goes: Partial<Record<GameId, Go>>
  /** The printer that runs off the mill at Nether Creak, by its id. Nothing until there is a wire, or when that printer has gone. */
  wire: string | null
  /** Which way Great Wobbling was leaning when you were last there. Its workbench is on a trolley, and is at that end of it. */
  leans: Lean
}

/** Why a print cannot start. */
export type WhyNot = 'busy' | 'not-measured' | 'too-big' | 'no-plastic' | 'quiet'
