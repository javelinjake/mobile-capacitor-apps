import type { ClaimView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { scribble } from './scribble'

export const CLAIM_BOT = {
  drawMs: [6_000, 20_000],
  voteMs: [3_000, 15_000],
} as const

/** A pretend player scribbles a claim, then votes for someone else's drawing at random and taps Done. */
export const claimBrain: BotBrain<ClaimView> = ({ game, view, me, playing, rng, config }) => {
  if (!playing)
    return null
  const key = `claim:${view.gamesPlayed}:${game.round}`
  if (game.phase === 'draw' && !game.submitted.includes(me))
    return { key: `${key}:draw`, waitMs: CLAIM_BOT.drawMs, message: () => ({ t: 'claim.submit', round: game.round, strokes: scribble(rng, config.claim.drawing) }) }
  if (game.phase !== 'vote' || game.done.includes(me))
    return null
  const others = game.drawings.filter(drawing => drawing.playerId !== me)
  if (game.yourVote === null && others.length > 0) {
    return {
      key: `${key}:vote:${game.awardIndex}`,
      waitMs: CLAIM_BOT.voteMs,
      message: () => ({ t: 'claim.vote', round: game.round, awardIndex: game.awardIndex, drawingId: rng.pick(others).id }),
    }
  }
  return { key: `${key}:done:${game.awardIndex}`, waitMs: [800, 2_500], message: () => ({ t: 'claim.done', round: game.round, awardIndex: game.awardIndex }) }
}
