import type { Ticket } from './club-state'
import type { GameConfig } from './config'
import { minigamesAt, minigamesWithDifficulty } from './config-minigames'

/**
 * The tuning a play runs on: the games get quicker in each league (`minigamesAt`), and a match moment is a single
 * round of its game. The app draws the game with this and the server replays it with this, so they always agree.
 */
export function playConfig(config: GameConfig, ticket: Pick<Ticket, 'kind' | 'tier' | 'boost' | 'difficulty'> | null): GameConfig {
  if (ticket?.kind === 'challenge')
    return { ...config, minigames: endlessMinigames(config) }
  const minigames = ticket?.difficulty !== undefined ? minigamesWithDifficulty(config.minigames, ticket.difficulty) : minigamesAt(config.minigames, ticket?.tier ?? 1)
  if (ticket?.kind !== 'chance')
    return minigames === config.minigames ? config : { ...config, minigames }
  // Clinical (`boost`): the free kick's zones and the corners of the goal are bigger, the keeper reaches less, and a
  // save has a bigger target.
  const up = 1 + (ticket.boost ?? 0)
  const down = 1 - (ticket.boost ?? 0)
  const { kick, pens, keeper, dribble } = minigames
  // A run at the defence: a few defenders, and Clinical narrows when each can make the tackle, around its middle.
  const tackleMiddle = (dribble.tackleFrom + dribble.tackleTo) / 2
  const tackleHalf = ((dribble.tackleTo - dribble.tackleFrom) / 2) * Math.max(0, down)
  return {
    ...config,
    minigames: {
      ...minigames,
      kick: { ...kick, rounds: 1, perfect: kick.perfect * up, good: kick.good * up, ok: kick.ok * up },
      pens: { ...pens, rounds: 1, reachX: pens.reachX * down, reachY: pens.reachY * down, cornerWidth: pens.cornerWidth * up, cornerHeight: pens.cornerHeight * up },
      keeper: { ...keeper, shots: 1, hitRadius: keeper.hitRadius * up },
      dribble: { ...dribble, defenders: config.moments.dribbleDefenders, tackleFrom: tackleMiddle - tackleHalf, tackleTo: tackleMiddle + tackleHalf },
    },
  }
}

/**
 * The daily challenge's tuning: every game endless, speeding up until nobody could keep up, at League 5's pace for
 * everyone (the leaderboard compares players in every league). Every player gets the same pattern from the day's seed.
 */
export function endlessMinigames(config: GameConfig): GameConfig['minigames'] {
  const { minigames } = config
  const endless = config.challenge.endless
  return {
    ...minigames,
    endless: true,
    kick: { ...minigames.kick, rounds: endless.kickRounds, ramp: endless.kickRamp },
    pens: { ...minigames.pens, rounds: endless.pensRounds, lastPace: endless.pensLastPace, rampRounds: endless.pensRampRounds, spreadEnd: endless.pensSpreadEnd },
    keeper: { ...minigames.keeper, shots: endless.keeperShots, lastWindowMs: endless.keeperLastWindowMs },
    keepy: { ...minigames.keepy, maxKicks: 100_000, maxSeconds: endless.keepySeconds },
    dribble: { ...minigames.dribble, defenders: endless.dribbleDefenders, lastGapMs: endless.dribbleLastGapMs, lastFallMs: endless.dribbleLastFallMs },
  }
}
