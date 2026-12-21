import type { PlayerId } from '../../types'
import type { Judging, JudgingView, Verdict } from '../shared/claims'

export interface PictureCard {
  id: string
  text: string
}

export interface PictureContent {
  /** The photo everyone is in, the same on every phone. */
  scenes: PictureCard[]
  /** Secret things to do in it. Some are made to clash. */
  briefs: PictureCard[]
}

/** Turns: someone takes each photo and has no brief. Timer: a phone on a self-timer, and everyone poses. */
export const PICTURE_VARIANTS = ['turns', 'timer'] as const
export type PictureVariant = typeof PICTURE_VARIANTS[number]

export interface PictureSummary {
  round: number
  photographer: PlayerId | null
  briefs: Record<PlayerId, PictureCard>
  verdicts: Record<PlayerId, Verdict>
  gained: Record<PlayerId, number>
}

export interface PictureState {
  kind: 'picture'
  players: PlayerId[]
  variant: PictureVariant
  /** Look: read the scene and your brief. Pose: get into place. Hold: the photo is taken. Judge: brief by brief. */
  phase: 'intro' | 'look' | 'pose' | 'hold' | 'judge' | 'summary' | 'results'
  round: number
  rounds: number
  sceneIds: string[]
  scene: PictureCard | null
  /** Who takes each photo, in turn, dealt at the start. Empty on the self-timer. */
  photographers: PlayerId[]
  photographer: PlayerId | null
  /** Secret until the judging: each player sees only their own. */
  briefs: Record<PlayerId, PictureCard>
  judging: Judging | null
  deadlineAt: number
  summary: PictureSummary | null
  scores: Record<PlayerId, number>
  /** Briefs pulled off, for a tie-break. */
  pulledOff: Record<PlayerId, number>
}

export interface PictureRank {
  playerId: PlayerId
  rank: number
  score: number
  pulledOff: number
}

export interface PictureView {
  kind: 'picture'
  phase: PictureState['phase']
  players: PlayerId[]
  variant: PictureVariant
  round: number
  rounds: number
  scene: PictureCard | null
  photographer: PlayerId | null
  deadlineAt: number
  yourBrief: PictureCard | null
  judging: JudgingView | null
  summary: PictureSummary | null
  scores: Record<PlayerId, number>
  ranking: PictureRank[]
}
