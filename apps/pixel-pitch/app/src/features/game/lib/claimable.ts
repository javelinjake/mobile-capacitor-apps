import type { GameConfig, GameResponse, Player } from '@ld/pixel-pitch-core'
import { waitingToClaim } from '@ld/pixel-pitch-core'

/**
 * How much is waiting to be claimed, for the badges: goals, Pass tiers and album sets (the login streak is on the
 * Club screen and counts on its tab). Read
 * from the rules' own `waitingToClaim`, so a badge never counts something the server would not pay.
 */
export function claimable(game: GameResponse, config: GameConfig, catalogue: readonly Player[]) {
  const waiting = waitingToClaim({ state: game.club.state, catalogue, config, now: game.now })
  return { goals: waiting.goals, pass: waiting.passTiers, album: waiting.albumSets }
}
