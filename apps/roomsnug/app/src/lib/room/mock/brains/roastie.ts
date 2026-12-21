import type { RoastieView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'

export const ROASTIE_BOT = {
  pickMs: [1200, 6500],
  /** How strongly a pretend player is drawn to the big dishes: 0 picks at random, higher goes for points. */
  greed: 1.2,
} as const

/**
 * A pretend player goes for the better dishes more often than not, so clashes happen, but not always. Once per round:
 * they cannot hear the table talk, so changing their mind would be guesswork.
 */
export const roastieBrain: BotBrain<RoastieView> = ({ game, view, playing, rng }) => {
  if (!playing || game.phase !== 'pick' || game.yourPick !== null || !game.menu)
    return null
  const dishes = game.menu.dishes
  return {
    key: `roastie:${view.gamesPlayed}:${game.round}`,
    waitMs: ROASTIE_BOT.pickMs,
    message: () => {
      const dish = dishes[rng.weighted(dishes.map(item => item.points ** ROASTIE_BOT.greed))]
      return { t: 'roastie.pick', round: game.round, dishId: dish.id }
    },
  }
}
