import type { PlayerId, Stroke } from '../../types'

/** The aftermath, drawn in the app by its id: a smashed greenhouse, a cat on the roof. */
export interface ClaimEvidence {
  id: string
  title: string
}

export interface ClaimContent {
  evidence: ClaimEvidence[]
}

/** What one player says caused it. */
export interface ClaimDrawing {
  id: string
  playerId: PlayerId
  strokes: Stroke[]
}

export interface ClaimDrawingView extends ClaimDrawing {
  /** Reported: by this viewer, or by enough people to hide it for everyone. Its strokes are left out. */
  hidden: boolean
}

/** One claim, settled: who got votes, who won what, and the points. */
export interface ClaimRoundup {
  round: number
  /** Votes each player's drawing got, over both awards. */
  votes: Record<PlayerId, number>
  /** For each award, the players whose drawings won it. */
  winners: PlayerId[][]
  gained: Record<PlayerId, number>
}

export interface ClaimState {
  kind: 'claim'
  players: PlayerId[]
  /** Evidence: the aftermath, big. Draw: what caused it. Gallery: every drawing in turn. Vote: one award at a time. */
  phase: 'intro' | 'evidence' | 'draw' | 'gallery' | 'vote' | 'roundup' | 'results'
  round: number
  rounds: number
  evidenceIds: string[]
  evidence: ClaimEvidence | null
  /** This round's drawings. Nobody sees another's until the gallery, which shows them in a shuffled order. */
  drawings: ClaimDrawing[]
  submitted: PlayerId[]
  galleryIndex: number
  awardIndex: number
  /** For each award this round, each voter's pick of drawing. */
  votes: Record<PlayerId, string>[]
  voteDone: PlayerId[]
  deadlineAt: number
  roundup: ClaimRoundup | null
  scores: Record<PlayerId, number>
  awardsWon: Record<PlayerId, number>
}

export interface ClaimRank {
  playerId: PlayerId
  rank: number
  score: number
  awards: number
}

export interface ClaimView {
  kind: 'claim'
  phase: ClaimState['phase']
  players: PlayerId[]
  round: number
  rounds: number
  evidence: ClaimEvidence | null
  deadlineAt: number
  submitted: PlayerId[]
  /** Every drawing, from the gallery on. Empty while drawing. */
  drawings: ClaimDrawingView[]
  galleryIndex: number
  awardIndex: number
  awards: string[]
  yourVote: string | null
  done: PlayerId[]
  roundup: ClaimRoundup | null
  scores: Record<PlayerId, number>
  ranking: ClaimRank[]
}
