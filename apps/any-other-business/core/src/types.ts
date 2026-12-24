import type { EndingId } from './content/endings'
import type { FactId } from './content/facts'
import type { RegularId } from './content/regulars'

export const METERS = ['residents', 'budget', 'echo', 'ducks'] as const
export type Meter = typeof METERS[number]
export type Meters = Record<Meter, number>

/** Approve is yes and reject is no. */
export type Side = 'yes' | 'no'

export interface Choice {
  /** What the button says: "Chips at last". */
  label: string
  /** What it does to the meters, before the month makes it bigger. */
  moves: Partial<Meters>
  /** A fact that becomes true, such as "the pond is a lake". */
  sets?: FactId
  /** A fact that stops being true. */
  clears?: FactId
  /** Another motion this one leads to. */
  followUp?: { motion: string, inMonths: number }
  /** An ending this choice brings about. */
  ends?: EndingId
}

export interface Motion {
  id: string
  regular: RegularId
  text: string
  /** What the minutes call it: "A van by the pond". */
  title: string
  /** What the clerk adds, whichever way it went: "The ducks were consulted." */
  aside: string
  yes: Choice
  no: Choice
  /** Facts that must be true before it can be brought. */
  needs?: FactId[]
  /** Facts that stop it being brought. */
  without?: FactId[]
  /** The months it may be brought in. 0 is May. Any month when left out. */
  months?: number[]
  /** How likely it is to be picked. 1 is normal. */
  weight: number
  /** Only ever arrives as a follow-up. */
  waits?: true
  /** Only brought when two by-laws contradict each other. */
  clash?: true
}

export interface Decision {
  motion: string
  regular: RegularId
  side: Side
  /** The meters once it was decided. The minutes and The Echo work out their numbers from these. */
  after: Meters
}

/** What is in front of the player. */
export type Showing = 'motion' | 'minutes' | 'echo'

export interface Term {
  /** Which term this is. The first is 1. */
  number: number
  /** Makes every pick in the term. The same seed and the same choices give the same term. */
  seed: number
  /** Motions decided so far. */
  count: number
  meters: Meters
  /** Oldest first, starting with the by-laws inherited from the last chair. */
  facts: FactId[]
  /** Follow-ups that have been promised, and the month each arrives. */
  due: { motion: string, month: number }[]
  decisions: Decision[]
  /** The motion on the table. */
  current: string
  showing: Showing
  ending?: EndingId
  /** True when this ending had never been found before. */
  endingIsNew?: boolean
}

export interface Settings {
  /** Approve and Reject only. The card does not drag. */
  buttonsOnly: boolean
  largePrint: boolean
  /** Follows the phone until it is changed here, which is what null means. */
  lessMovement: boolean | null
  showChanges: boolean
  sound: boolean
  /** Null until the player has been asked. Nothing is counted before then. */
  shareCounts: boolean | null
}

export interface Save {
  version: 1
  bought: boolean
  /** The first term is free, and there is only one of those. Clearing the game doesn’t bring it back. */
  freeTermUsed: boolean
  termsPlayed: number
  /** The most months in the chair in any one term. */
  bestMonths: number
  /** In the order they were found. */
  endings: EndingId[]
  regularsMet: RegularId[]
  /** The last few facts of the last term, which the next chair inherits. */
  byLaws: FactId[]
  /** Which term each motion was last brought in. */
  lastSeen: Record<string, number>
  settings: Settings
  /** How many times the game has been opened. The second is when it asks about counting. */
  launches: number
  /** Stays after it has ended, so the ending can be read again, until the next term starts. */
  term?: Term
}
