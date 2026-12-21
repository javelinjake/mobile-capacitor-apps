import type { SoundsView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { groupOf } from '@ld/roomsnug-core'

export const SOUNDS_BOT = {
  pickMs: [3_000, 12_000],
  /** How often a pretend player hears its match right. The rest of the time it guesses, or leaves it blank. */
  right: 0.5,
  blank: 0.15,
} as const

/**
 * A pretend player cannot hear anyone, so it peeks at who really has its sound and gets it right about half the time.
 * Otherwise it guesses someone at random, or now and then leaves it blank. Once a round.
 */
export const soundsBrain: BotBrain<SoundsView> = ({ game, view, me, playing, rng, truth }) => {
  if (!playing || game.phase !== 'perform' || game.yourPicks.length > 0 || !game.yourSound || truth.game?.kind !== 'sounds')
    return null
  const mates = groupOf(truth.game, me)?.players.filter(id => id !== me) ?? []
  const others = game.players.filter(id => id !== me)
  return {
    key: `sounds:${view.gamesPlayed}:${game.round}`,
    waitMs: SOUNDS_BOT.pickMs,
    message: () => {
      const roll = rng.next()
      const playerIds = roll < SOUNDS_BOT.right
        ? mates
        : roll < 1 - SOUNDS_BOT.blank ? rng.shuffle(others).slice(0, game.matches) : []
      return { t: 'sounds.pick', round: game.round, playerIds }
    },
  }
}
