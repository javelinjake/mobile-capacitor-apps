import type { GameConfig, Reward } from './config'
import type { FlowContext, FlowResult } from './flow'
import { GameRuleError } from './errors'

type Crews = Pick<GameConfig, 'crews'>

/** The level a crew treasury has reached (0 before the first), its chest bonus, and what the next level needs. */
export function treasuryLevel(total: number, config: Crews): { level: number, chestBonus: number, next: { coins: number, chestBonus: number } | null } {
  const { levels } = config.crews.treasury
  const reached = levels.filter(level => total >= level.coins)
  return {
    level: reached.length,
    chestBonus: reached.at(-1)?.chestBonus ?? 0,
    next: levels[reached.length] ?? null,
  }
}

/** A chest with the treasury's bonus on the coins in it. */
export function withTreasury(rewards: readonly Reward[], chestBonus: number): Reward[] {
  return rewards.map(reward => (reward.kind === 'coins' && chestBonus > 0 ? { ...reward, amount: Math.round(reward.amount * (1 + chestBonus)) } : reward))
}

/**
 * Gives coins from the club to its crew's treasury: whole coins, at least `giveMin`, no more than the club has. The
 * api adds them to the crew's total in the same transaction; they are spent for good.
 */
export function giveToTreasury(ctx: FlowContext, coins: number): FlowResult<{ coins: number }> {
  const { state, config } = ctx
  if (!Number.isInteger(coins) || coins < config.crews.treasury.giveMin)
    throw new GameRuleError('give-min', `Give at least ${config.crews.treasury.giveMin.toLocaleString('en-GB')} coins.`)
  if (state.coins < coins)
    throw new GameRuleError('coins', `You have ${state.coins.toLocaleString('en-GB')} coins.`)
  return {
    state: { ...state, coins: state.coins - coins },
    ledger: [{ currency: 'coins', amount: -coins, reason: 'crew-treasury' }],
    extra: { coins },
  }
}
