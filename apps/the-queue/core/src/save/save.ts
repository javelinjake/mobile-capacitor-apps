import type { RumourId } from '../content/rumours'
import type { AwayCard } from '../rules/away'
import type { Queue } from '../rules/queue'
import type { Said } from '../rules/talk'
import { newQueue } from '../rules/queue'

/** The newest save this build writes. One with a higher number came from a newer build. */
export const SAVE_VERSION = 1

/**
 * Where the player is in the whole thing. `start` is shown once. From `round` on it's the ending, one step at a time, so
 * closing the app comes back to the same one.
 *
 * - `round`: All the way round, and the last five lines being said.
 * - `quiet`: the counters stop, then the sound, then nothing happens.
 * - `next`: You're next.
 * - `dark`, then `clerk`: what was it you wanted?
 * - `stamp`: the ticket, before she stamps it. `ticket`: after.
 * - `credits`: the walk down the queue.
 * - `after`: After the ending.
 */
export const STEPS = ['start', 'playing', 'round', 'quiet', 'next', 'dark', 'clerk', 'stamp', 'ticket', 'credits', 'after'] as const
export type Step = typeof STEPS[number]

export interface Ticket {
  /** Empty if they typed nothing. */
  wanted: string
  /** Seconds played. */
  waited: number
  rumours: RumourId[]
}

export interface Settings {
  biggerPeople: boolean
  plainNumbers: boolean
  sound: boolean
  reminder: boolean
  /** Null follows the phone, until they choose. */
  lessMovement: boolean | null
  buttonsLeft: boolean
  /** Anonymous counts. */
  counts: boolean
}

/** Everything kept on the phone. */
export interface Save {
  version: typeof SAVE_VERSION
  step: Step
  queue: Queue
  /** What has been said in this place. In `round`, how many of the last lines have been. */
  said: Said
  /** The card to show about time away, until it has been read. */
  away: AwayCard | null
  /** What's in the clerk's box so far. */
  draft: string
  /** How far down the credits they've walked, from 0 to 1. */
  walked: number
  /** From the last time they finished. Starting again keeps it. */
  ticket: Ticket | null
  paid: boolean
  /** You've come this far has opened by itself. It only does that once. */
  offered: boolean
  /** When this queue was started, in UTC milliseconds. */
  startedAt: number
  settings: Settings
}

export const FIRST_SETTINGS: Settings = {
  biggerPeople: false,
  plainNumbers: false,
  sound: true,
  reminder: false,
  lessMovement: null,
  buttonsLeft: false,
  counts: false,
}

export function newSave(now: number): Save {
  return {
    version: SAVE_VERSION,
    step: 'start',
    queue: newQueue(now),
    said: [],
    away: null,
    draft: '',
    walked: 0,
    ticket: null,
    paid: false,
    offered: false,
    startedAt: now,
    settings: FIRST_SETTINGS,
  }
}
