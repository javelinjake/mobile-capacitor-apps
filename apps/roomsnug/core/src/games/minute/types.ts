import type { PlayerId } from '../../types'

/** A question with a sliding answer, such as "When someone says 'in a minute', how many minutes do they mean?". */
export interface MinuteQuestion {
  id: string
  text: string
  min: number
  max: number
  step: number
  /** Written before and after a value: "£" 20, 45 "min". */
  prefix?: string
  suffix?: string
}

export interface MinuteContent {
  questions: MinuteQuestion[]
}

export interface MinuteReveal {
  /** The room's middle answer. Null when nobody answered. */
  middle: number | null
  answers: Record<PlayerId, number>
  guesses: Record<PlayerId, number>
  /** Points each player got for their guess. */
  gained: Record<PlayerId, number>
}

export interface MinuteState {
  kind: 'minute'
  players: PlayerId[]
  /** Answer your own, then guess where the room's middle answer will land. */
  phase: 'intro' | 'answer' | 'guess' | 'reveal' | 'results'
  index: number
  total: number
  questionIds: string[]
  question: MinuteQuestion | null
  deadlineAt: number
  /** Secret until the reveal. A value can be moved until the player taps Done or the time is up. */
  answers: Record<PlayerId, number>
  guesses: Record<PlayerId, number>
  /** Who has tapped Done on this stage. */
  done: PlayerId[]
  reveal: MinuteReveal | null
  scores: Record<PlayerId, number>
  /** How far each player's guesses were from the middle, in all, as a share of each question's range. For a tie-break. */
  miss: Record<PlayerId, number>
}

export interface MinuteRank {
  playerId: PlayerId
  rank: number
  score: number
}

export interface MinuteView {
  kind: 'minute'
  phase: MinuteState['phase']
  players: PlayerId[]
  index: number
  total: number
  question: MinuteQuestion | null
  deadlineAt: number
  done: PlayerId[]
  yourAnswer: number | null
  yourGuess: number | null
  reveal: MinuteReveal | null
  scores: Record<PlayerId, number>
  ranking: MinuteRank[]
}
