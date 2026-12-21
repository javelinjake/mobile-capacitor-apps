import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import { dayIndex, kickoffPrice, usedToday } from '@ld/pixel-pitch-core'

/**
 * Whether the next league match can be kicked off now: free in the opening run, or for gems while some are left
 * today and the club has the gems. Not while a live moment from the last one is still to take.
 */
export function canKickOff(game: GameResponse, config: GameConfig, now: number) {
  const { state } = game.club
  const live = state.live && state.live.fixtureNo >= 0 && state.live.expiresAt !== null && state.live.expiresAt > now
  const price = kickoffPrice(state, config, now)
  return !live && (price.free || (price.left >= 1 && state.idle.gems >= price.gems))
}

/** How many more friendlies can be played today (paid or for fun): the home card and the full-time screen both ask. */
export function friendliesLeft(state: GameResponse['club']['state'], config: GameConfig, now: number) {
  return Math.max(0, config.friendly.maxPerDay - usedToday(state.friendlies.paid, dayIndex(now, config)))
}
