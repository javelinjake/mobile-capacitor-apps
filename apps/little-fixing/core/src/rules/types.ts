import type { Tub } from './beach'
import type { BookSoFar } from './book'
import type { AreaId, BenchResult, FinishId, Lean, PlaceId, PlasticId, SkillId, Who } from './id-types'
import type { OddSaid } from './odd-cards'
import type { PlanSoFar } from './plan-list'
import type { Box, Card, Delivery, Entry, Fitted, Plate, Print, Printer } from './print-types'
import type { SinceTheLight } from './since-the-light'
import type { GearId } from './village-types'

export type * from './id-types'
export type { Part } from './part-types'
export type * from './print-types'
export type * from './village-types'

/** The save, which is one player’s game. The other shapes the rules work on have files of their own, and all of them come from here as well. */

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
export interface Save extends SinceTheLight {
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
   * What you picked up on the beach today, and the bits in your bag still to be sorted. `tubs` is where you have put the
   * ones off the belt so far, `wound` how many tens are filament now, and `lumpy` how many prints left of Beach came out lumpy.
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
