import type { TeaView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { kicksOf, rideTray, roadPush } from '@ld/roomsnug-core'
import { createRng } from '@ld/utils/random/rng'

export const TEA_BOT = {
  readyMs: [1_000, 4_000],
  /** How much of the road's push a pretend player leans into, and how late. */
  skill: [0.55, 1] as const,
  lagMs: [250, 700] as const,
  /** How likely one is to ring the bell, and when in the ride. */
  bellChance: 0.6,
  bellAt: [6_000, 30_000] as const,
} as const

/**
 * A pretend player holds its tray, then rides with a skill and a reaction time of its own: it leans into the road a
 * bit late and not quite far enough, and works out its tea the same way a phone does. Some ring the bell.
 */
export const teaBrain: BotBrain<TeaView> = ({ game, view, me, playing, config, now }) => {
  if (!playing)
    return null
  const key = `tea:${view.gamesPlayed}`
  if (game.phase === 'board')
    return game.ready.includes(me) ? null : { key: `${key}:ready`, waitMs: TEA_BOT.readyMs, message: () => ({ t: 'tea.ready' }) }
  const elapsed = now - game.rideStartAt
  if (game.phase !== 'ride' || elapsed < 0)
    return null
  // Rolled from the game and the player, so it rides the same way on every look.
  const rng = createRng(`${key}:${me}`)
  // After a pause the ride starts again: its new start in the key lets the bot ring and report all over again.
  const ride = `${key}:${game.rideStartAt}`
  const between = ([low, high]: readonly [number, number]) => low + rng.next() * (high - low)
  const skill = between(TEA_BOT.skill)
  const lag = between(TEA_BOT.lagMs)
  const bellAt = rng.next() < TEA_BOT.bellChance ? between(TEA_BOT.bellAt) : null
  const { tea } = config
  if (bellAt !== null && elapsed >= bellAt && elapsed < tea.rideMs - tea.bellCutoffMs && !game.bells.some(bell => bell.by === me))
    return { key: `${ride}:bell`, waitMs: [0, 300], message: () => ({ t: 'tea.bell' }) }
  const report = Math.floor(elapsed / tea.reportMs)
  const until = Math.min(tea.rideMs, elapsed)
  return {
    key: `${ride}:level:${report}`,
    waitMs: [0, 400],
    message: () => {
      const kicks = kicksOf(game.route, game.bells, game.rideStartAt, tea.bellKick)
      const tray = rideTray(game.route, kicks, at => skill * roadPush(game.route, at - lag, tea.route.easeMs), until, tea)
      return { t: 'tea.level', level: Math.round(tray.tea * 10) / 10 }
    },
  }
}
