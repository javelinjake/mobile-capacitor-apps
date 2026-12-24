import type { Board, HitKind, Point } from '../board/types'
import type { LandlordId } from '../landlords/types'
import type { MatId } from '../mats/types'

/** A dart in the board, and what it came to. */
export interface Hit extends Point {
  kind: HitKind
  /** The number on the board. 25 for either bull, 0 for a miss. */
  number: number
  /** What the number counts as, which a mat can change. */
  base: number
  /** Nothing if the landlord won’t have it. */
  times: number
  points: number
}

/** One match. Plain data, so it can be written down after every dart and read back. */
export interface Match {
  target: number
  score: number
  dartsLeft: number
  dartsInATurn: number
  hits: readonly Hit[]
  /** How many of those hits are in the turn being thrown. */
  inThisTurn: number
  turnScore: number
  /** Misses that have come back, with Boomerang. */
  cameBack: number
  /** Turns thrown again, with Second wind. */
  thrownAgain: number
  over: 'won' | 'lost' | null
}

/** Nine matches, three pubs. Plain data, like a match. */
export interface Run {
  /** Decides the landlords and what is offered. The throws are the player’s own. */
  seed: number
  /** Matches won, so also the one being played, counting from 0. */
  match: number
  /** In the order they were picked. */
  mats: readonly MatId[]
  /** One for each pub. */
  landlords: readonly LandlordId[]
  /** Points carried over from the last match, with On the slate. */
  slate: number
  /** Matches lost and played again, with Lock-in. */
  livesUsed: number
}

/** What a mat or a landlord is told while a dart is being scored. The dart itself is not in `match` yet. */
export interface Scoring { board: Board, match: Match }
