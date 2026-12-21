import type { NormalView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { judgeMove } from './judge'

export const NORMAL_BOT = {
  /** How often a pretend player says it pulled its mission off, and when. */
  claims: 0.6,
  claimMs: [8_000, 40_000],
} as const

/** A pretend player claims its mission some of the time, and judges everyone else's. */
export const normalBrain: BotBrain<NormalView> = ({ game, view, me, playing, rng }) => {
  if (!playing)
    return null
  const key = `normal:${view.gamesPlayed}`
  if (game.phase === 'judge')
    return judgeMove(game.judging, game.round, game.players, me, key, () => rng.next())
  if (game.phase !== 'discuss' || game.youClaimed)
    return null
  return {
    key: `${key}:claim:${game.round}`,
    waitMs: NORMAL_BOT.claimMs,
    message: () => ({ t: 'normal.claim', round: game.round, done: rng.next() < NORMAL_BOT.claims }),
  }
}
