import type { HalfWay, HowItWent, Line, Save } from '@ld/little-fixing-core'
import type { CSSProperties } from 'react'

/** What the page of every big day is given. The village waits while it is open, so nothing on it is ever in a hurry. */
export interface BigDayPageProps {
  save: Save
  /** What you pressed A on, for a day with something in more than one place. */
  thing?: string
  /** The thing you printed for it, by its id, or null when somebody has lent you theirs. */
  brought: string | null
  /** Where the page goes. Hand it to `MatPage`. */
  style: CSSProperties
  /** Nothing moves by itself, and anything that would take a moment is over at once. */
  isCalm: boolean
  /**
   * You have done something. `how` is how it ends if you wander off now, so say it after every move worth keeping. Until the
   * first of these, closing the page costs nothing.
   *
   * `halfWay` is for when the app is shut before the end. `isOver` goes with the last move, once there is nothing left to do
   * but hear how it went: then B, or coming back later, is the same as `done`. A `bookmark` is where you had got to, in
   * shorthand of your own, for the page to carry on from: `halfDone(save, id)?.bookmark` is it, the next time it opens.
   */
  soFar: (how: HowItWent, halfWay?: HalfWay) => void
  /** Your part is over. `also` is anything else to say about it, before the words for how it went. The words for an `answer` go in `answers`, and are said by themselves. */
  done: (how: HowItWent, also?: readonly Line[]) => void
  /** Wandering off, which is what the × does. */
  leave: () => void
}
