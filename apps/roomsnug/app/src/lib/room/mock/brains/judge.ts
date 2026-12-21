import type { JudgingView } from '@ld/roomsnug-core'
import type { BotMove } from './types'
import { votersFor } from '@ld/roomsnug-core'

export const JUDGE_BOT = {
  voteMs: [1_500, 6_000],
  /** Pretend players cannot see or hear anything, so they are generous judges, mostly. */
  yes: 0.65,
} as const

/** A pretend player's vote on the claim that is open, once each. */
export function judgeMove(judging: JudgingView | null, round: number, players: string[], me: string, key: string, roll: () => number): BotMove | null {
  if (!judging || judging.stage !== 'vote' || judging.yourVote !== null || !votersFor(players, judging.item).includes(me))
    return null
  return {
    key: `${key}:${round}:${judging.index}`,
    waitMs: JUDGE_BOT.voteMs,
    message: () => ({ t: 'judge.vote', round, index: judging.index, yes: roll() < JUDGE_BOT.yes }),
  }
}
