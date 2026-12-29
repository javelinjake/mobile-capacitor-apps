import type { Hall } from '../goods/jobs'
import type { Held, Thing } from '../goods/things'
import type { PersonId } from '../people/types'

/**
 * Somebody at the stall. `top` and `patience` are secrets: nothing a player can see or hear may be worked out from them.
 * Screens are given a `CustomerView` (view.ts), which has neither.
 */
export interface Customer {
  id: number
  who: PersonId
  wants: Thing
  /** What it usually goes for. */
  usual: number
  /** The most they will pay, in pounds. */
  top: number
  /** What they will pay now. It only goes up. */
  offer: number
  /** What they would have paid to begin with. */
  firstOffer: number
  /** How many more prices that are too much they will sit through. */
  patience: number
  /** How many more things can come out of the van before they leave. */
  goesLeft: number
  /** Every price asked so far. */
  asked: readonly number[]
  /** Which of their opening lines they came with. */
  opener: number
}

/** One of the three places at the stall. */
export type Place = 0 | 1 | 2
export const PLACES: readonly Place[] = [0, 1, 2]

export interface Sale {
  who: PersonId
  thing: Thing
  price: number
  usual: number
  /** Their first offer, taken without asking for more. */
  isFirstOffer: boolean
}

/**
 * A market day, as one plain object. Every tap changes it through `play`, the screen draws what it finds, and the robots
 * and the server play the same one with no screen.
 */
export interface Day {
  number: number
  /** Where the day’s random numbers come from, and how many have been used, so it carries on the same after a restart. */
  seed: number
  drawn: number
  hall: Hall
  /** The two lines that turn up more often, at a Sunday fair. */
  favoured: readonly number[] | null
  /** How many things are left in the van. */
  van: number
  /** The spaces that are clear. The hall says how many. */
  board: readonly (Held | null)[]
  here: readonly (Customer | null)[]
  /** Everybody who will come today, in order, and how many of them already have. */
  people: readonly PersonId[]
  arrived: number
  sold: readonly Sale[]
  takings: number
  /** Everybody who left with nothing. */
  walked: number
  /** How many things have come out of the van. */
  moves: number
  nextId: number
}

/** One tap that counts. The Sunday fair sends the server a list of these, and nothing else. */
export type Move
  = { kind: 'van' }
    | { kind: 'put', from: number, to: number }
    | { kind: 'scrap', at: number }
    | { kind: 'ask', at: number, place: Place, price: number }
    | { kind: 'take', at: number, place: Place }

export type Happened
  /** It could not be done, and the day has not changed. */
  = { kind: 'nothing' }
    | { kind: 'out', at: number }
    | { kind: 'made', at: number, thing: Thing }
    | { kind: 'moved' }
    | { kind: 'scrapped', price: number }
    /** They came up, and are still here. */
    | { kind: 'more' | 'cross', offer: number }
    /** `wouldHave` is what they would have gone to. It is told only now that it cannot help. */
    | { kind: 'sold', sale: Sale, wouldHave: number, customer: number, opener: number }
    | { kind: 'gone', who: PersonId, thing: Thing, customer: number, opener: number }

export interface Played { day: Day, happened: Happened }
