import type { SealedDay } from '../day/sealed'
import type { Move, Place } from '../day/types'
import type { Held, ThingKey } from '../goods/things'
import type { PersonId } from '../people/types'

/** The newest save format this build writes. A save with a higher number came from a newer build. */
export const SAVE_VERSION = 1 as const

export interface Settings {
  voices: boolean
  /** China, clocks and coins. */
  sounds: boolean
  music: boolean
  /** Words under each picture. */
  names: boolean
  nobodyLeaves: boolean
  /** Up and down a pound at a time. */
  buttons: boolean
  /** What they would have gone to, once it is sold. */
  wouldHavePaid: boolean
  /** Anonymous counts, off until allowed. */
  shareCounts: boolean
}

export const FIRST_SETTINGS: Settings = {
  voices: true,
  sounds: true,
  music: true,
  names: false,
  nobodyLeaves: false,
  buttons: false,
  wouldHavePaid: true,
  shareCounts: false,
}

/** Who you are talking to, and which space their thing is in. */
export interface Facing { at: number, place: Place }

/** What the end of a day says. It stays until the next morning. */
export interface Night {
  day: number
  sales: number
  walked: number
  best: { who: PersonId, thing: ThingKey, price: number } | null
  takings: number
}

/** One go at a Sunday: what was done, in order. The day is played from that, here and on the server. */
export interface FairGo {
  moves: readonly Move[]
  facing: Facing | null
  isPackedUp: boolean
}

/** Everything the phone remembers. */
export interface Save {
  version: typeof SAVE_VERSION
  /** Made up when the game was started. Everybody’s days come from it. */
  game: number
  /** The day it is, from 1. */
  day: number
  /** Put by for the hall. */
  pot: number
  jobsDone: number
  /** What is on the stall between days. */
  board: readonly (Held | null)[]
  today: SealedDay | null
  facing: Facing | null
  night: Night | null
  /** The day the doors opened. */
  openedOn: number | null
  /** Things seen on your stall, whether you made them or they came out of the van. */
  found: readonly ThingKey[]
  /** Two things have been put together, so nobody needs telling how. */
  hasMade: boolean
  /** How many times each person has bought something. */
  soldTo: Partial<Record<PersonId, number>>
  /** The most each person has ever paid. */
  mostPaid: Partial<Record<PersonId, number>>
  soldOf: Partial<Record<ThingKey, number>>
  /** The most anybody has paid for each thing. */
  best: Partial<Record<ThingKey, { price: number, who: PersonId }>>
  /** Sundays by date. Only the newest few are kept. */
  fairs: Record<string, FairGo>
  /** The first Sunday opened is free. This is its date. */
  freeFair: string | null
  /** The one purchase. */
  unlocked: boolean
  /** The buy screen has come up by itself after the fourth job. It only does that once. */
  offered: boolean
  /** A first name, given only when joining a table. */
  name: string
  settings: Settings
}

export function newSave(): Save {
  return {
    version: SAVE_VERSION,
    game: 0,
    day: 1,
    pot: 0,
    jobsDone: 0,
    board: [],
    today: null,
    facing: null,
    night: null,
    openedOn: null,
    found: [],
    hasMade: false,
    soldTo: {},
    mostPaid: {},
    soldOf: {},
    best: {},
    fairs: {},
    freeFair: null,
    unlocked: false,
    offered: false,
    name: '',
    settings: FIRST_SETTINGS,
  }
}
