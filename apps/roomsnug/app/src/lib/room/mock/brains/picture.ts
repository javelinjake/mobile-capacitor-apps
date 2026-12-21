import type { PictureView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { judgeMove } from './judge'

/** A pretend player strikes a pose (nothing to send) and judges everyone else's brief. */
export const pictureBrain: BotBrain<PictureView> = ({ game, view, me, playing, rng }) => {
  if (!playing || game.phase !== 'judge')
    return null
  return judgeMove(game.judging, game.round, game.players, me, `picture:${view.gamesPlayed}`, () => rng.next())
}
