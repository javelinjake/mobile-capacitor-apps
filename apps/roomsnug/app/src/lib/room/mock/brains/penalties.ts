import type { PenaltiesView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'

export const PENALTIES_BOT = { aimMs: [800, 4000] } as const

export const penaltiesBrain: BotBrain<PenaltiesView> = ({ game, view, me, playing, rng, config }) => {
  if (!playing || game.phase !== 'aim' || game.yourChoice !== null)
    return null
  const match = game.matches.find(item => !item.done && (item.a === me || item.b === me))
  if (!match)
    return null
  const zones = game.suddenDeath ? config.penalties.columns : config.penalties.columns * config.penalties.rows
  return { key: `pen:${view.gamesPlayed}:${match.a}:${game.kick}`, waitMs: PENALTIES_BOT.aimMs, message: () => ({ t: 'pens.choose', kick: game.kick, zone: rng.int(0, zones - 1) }) }
}
