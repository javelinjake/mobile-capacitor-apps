import type { PlayerId } from '../../types'

/** Something to do out loud while everyone else counts in their heads, such as "Count backwards from 100 in sevens". */
export interface WaitCard {
  id: string
  text: string
}

export interface WaitContent {
  distractions: WaitCard[]
}

export interface WaitReveal {
  round: number
  targetMs: number
  /** When each tapper tapped, from the start. A tapper who did not tap is not here. */
  taps: Record<PlayerId, number>
  distractors: PlayerId[]
  gained: Record<PlayerId, number>
}

export interface WaitState {
  kind: 'wait'
  players: PlayerId[]
  /** The brief shows the target and who is distracting; the count runs the hidden clock. */
  phase: 'intro' | 'brief' | 'count' | 'reveal' | 'results'
  round: number
  rounds: number
  targetMs: number
  /** Server time the clock starts, a moment after the count opens, so every phone starts together. */
  startAt: number
  deadlineAt: number
  /** This round's distractors. They perform their card and do not tap. */
  distractors: PlayerId[]
  /** Each distractor's card. Only they see theirs. */
  cards: Record<PlayerId, WaitCard>
  /** Secret until the reveal. One tap each. */
  taps: Record<PlayerId, number>
  reveal: WaitReveal | null
  scores: Record<PlayerId, number>
  /** Rounds each player has distracted, so the role goes round. */
  distracted: Record<PlayerId, number>
}

export interface WaitRank {
  playerId: PlayerId
  rank: number
  score: number
}

export interface WaitView {
  kind: 'wait'
  phase: WaitState['phase']
  players: PlayerId[]
  round: number
  rounds: number
  targetMs: number
  startAt: number
  deadlineAt: number
  distractors: PlayerId[]
  /** Your card, when you are distracting this round. */
  yourCard: WaitCard | null
  /** When you tapped. Nobody sees anyone else's tap, or even whether they have, until the reveal. */
  yourTap: number | null
  reveal: WaitReveal | null
  scores: Record<PlayerId, number>
  ranking: WaitRank[]
}
