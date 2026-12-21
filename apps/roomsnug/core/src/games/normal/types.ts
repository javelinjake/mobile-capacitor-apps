import type { PlayerId } from '../../types'
import type { ClaimItem, Judging, JudgingView, Verdict } from '../shared/claims'

export interface NormalCard {
  id: string
  text: string
}

export interface NormalContent {
  /** A problem the room talks over, the same on every phone. */
  problems: NormalCard[]
  /** Secret missions that work with any problem. */
  missions: NormalCard[]
}

/** One round, shown when it ends: every mission, whether it was claimed, what the room said and the points. */
export interface NormalSummary {
  round: number
  missions: Record<PlayerId, NormalCard>
  claimed: PlayerId[]
  verdicts: Record<PlayerId, Verdict>
  gained: Record<PlayerId, number>
}

export interface NormalState {
  kind: 'normal'
  players: PlayerId[]
  /** Discuss: talk the problem over and slip your mission in. Judge: the room rules on each claim. */
  phase: 'intro' | 'discuss' | 'judge' | 'summary' | 'results'
  round: number
  rounds: number
  problemIds: string[]
  problem: NormalCard | null
  /** Secret: each player sees only their own until the judging. */
  missions: Record<PlayerId, NormalCard>
  /** Who says they did it. Secret until the judging, or claiming would give it away. */
  claimed: PlayerId[]
  judging: Judging | null
  deadlineAt: number
  summary: NormalSummary | null
  scores: Record<PlayerId, number>
  /** Missions the room accepted, for a tie-break. */
  accepted: Record<PlayerId, number>
}

export interface NormalRank {
  playerId: PlayerId
  rank: number
  score: number
  accepted: number
}

export interface NormalView {
  kind: 'normal'
  phase: NormalState['phase']
  players: PlayerId[]
  round: number
  rounds: number
  problem: NormalCard | null
  deadlineAt: number
  yourMission: NormalCard | null
  youClaimed: boolean
  judging: JudgingView | null
  summary: NormalSummary | null
  scores: Record<PlayerId, number>
  ranking: NormalRank[]
}

export type { ClaimItem }
