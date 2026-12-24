import type { Board } from '../board/types'
import type { Hit, Scoring } from '../run/types'

export type MatKind = 'board' | 'dart' | 'score' | 'luck'

/**
 * What a mat does. Every part is optional, and each happens at one fixed point (see run/score-dart.ts), so the order mats
 * were picked in never changes the answer. Two of the same (Copycat) go twice as far.
 */
export interface Effect {
  /** Changes to the board itself, made for the whole match. */
  board?: (board: Board) => Board
  /** In the air: shares of the usual luck, sideways error and up-and-down error. */
  wander?: number
  side?: number
  up?: number
  /** How much of the way to the last dart it drifts. */
  pull?: number
  /** Changes what was hit. */
  hit?: (hit: Hit, scoring: Scoring) => Partial<Pick<Hit, 'base' | 'times'>>
  /** Points added, then what they are multiplied by. */
  add?: (hit: Hit, scoring: Scoring) => number
  times?: (hit: Hit, scoring: Scoring) => number
  /** For patterns. `hits` ends with this dart. */
  bonus?: (hit: Hit, hits: readonly Hit[]) => number
  roundTo?: number
  /** At the end of a turn: extra for the turn, or throw it again. */
  turn?: (score: number) => number
  throwAgainUnder?: number
  /** Wins the match whatever the score. */
  wins?: (hits: readonly Hit[]) => boolean
  darts?: number
  freeDarts?: number
  missesThatComeBack?: number
  /** A share of the usual target. */
  target?: number
  slate?: number
  choices?: number
  lives?: number
  /** Does what the mat before it does. */
  copies?: true
}

export interface MatDetails extends Effect {
  name: string
  /** One line, for the card. */
  text: string
  kind: MatKind
  /** Turns up before the game is bought. The rest come with it. */
  free: boolean
  /** A second one would do nothing, so Copycat looks past it to the mat before. */
  oneIsPlenty?: true
}

/** The ids are in every save and every tonight’s run, so one is never changed or used again. */
export type MatId
  = 'fat' | 'doubles' | 'bull' | 'seven' | 'swap' | 'rim' | 'low' | 'red'
    | 'spare' | 'heavy' | 'magnet' | 'straight' | 'slow' | 'golden' | 'last' | 'twin' | 'boomerang' | 'free'
    | 'odd' | 'even' | 'hat' | 'clock' | 'again' | 'trouble' | 'bubble' | 'market' | 'ton' | 'change' | 'warm' | 'finish' | 'pair'
    | 'shanghai' | 'wind' | 'house' | 'slate' | 'dog' | 'regular' | 'lock' | 'copy' | 'chalk'

export interface Mat extends MatDetails { id: MatId }
