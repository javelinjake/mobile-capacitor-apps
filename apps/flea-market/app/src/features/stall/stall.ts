import type { Facing, Happened, Move, StallView } from '@ld/flea-market-core'

/**
 * What the stall’s screen needs from whoever is running it. A market day and the Sunday fair are the same screen with a
 * different one of these behind it.
 */
export interface Stall {
  title: string
  view: StallView
  facing: Facing | null
  isFair: boolean
  /** What has been learned so far, so that nobody is shown twice. */
  hasMade: boolean
  hasSold: boolean
  /** Does one thing, and says what came of it and how the stall stands now. */
  tap: (move: Move) => { happened: Happened, view: StallView }
  face: (facing: Facing | null) => void
}
