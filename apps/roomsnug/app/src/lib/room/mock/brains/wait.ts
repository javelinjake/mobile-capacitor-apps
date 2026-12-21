import type { WaitView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { createRng } from '@ld/utils/random/rng'

export const WAIT_BOT = {
  /** How far out a pretend player's count drifts, either way, in milliseconds. Worse with a distraction on. */
  drift: 1_500,
  distractedDrift: 2_500,
} as const

/**
 * A pretend player counts in its head, badly: it taps near the target, plus or minus a drift. A distractor does
 * nothing on screen (it would be talking).
 */
export const waitBrain: BotBrain<WaitView> = ({ game, view, me, playing, config }) => {
  if (!playing || game.phase !== 'count' || game.yourTap !== null || game.distractors.includes(me))
    return null
  // The count's start is in the key: after a pause the round is counted again, and the bot must tap again.
  const key = `wait:${view.gamesPlayed}:${game.round}:${game.startAt}`
  // Rolled from the round and the player, so the time it waits and the time it claims are the same on every tick.
  const rng = createRng(`wait:${view.gamesPlayed}:${game.round}:${me}`)
  const drift = game.distractors.length > 0 ? WAIT_BOT.distractedDrift : WAIT_BOT.drift
  const at = Math.max(config.wait.clockShowMs, game.targetMs + Math.round((rng.next() + rng.next() - 1) * drift))
  const after = config.room.leadMs + at
  return { key, waitMs: [after, after], message: () => ({ t: 'wait.tap', round: game.round, elapsedMs: at }) }
}
