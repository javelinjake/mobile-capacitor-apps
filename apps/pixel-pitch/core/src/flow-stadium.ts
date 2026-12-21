import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import { pendingTrayTokens } from './advance'
import { GameRuleError } from './errors'
import { collectTray } from './flow-arcade'
import { checkBuildSlot, startBuild } from './flow-grounds'
import { recordProgress } from './progress'
import { checkSeen } from './seen'
import { payWithPile, stadiumPile } from './stadium-pile'

/** The stadium's picture: stage 1 for levels 1-3, stage 2 for 4-7, stage 3 for 8-10. */
export function stadiumStage(level: number) {
  return level >= 8 ? 3 : level >= 4 ? 2 : 1
}

/**
 * What has piled up while the player was away, and whether each is worth offering a Collect for: a few coins or
 * tokens are left to grow (`stadium.collectPromptCoins`, `cabinets.trayPromptTokens`). The server still takes any
 * amount; this is only what the app offers.
 */
export function idleToCollect(state: Pick<ClubState, 'idle' | 'league' | 'played'>, config: GameConfig, now: number) {
  const coins = stadiumPile(state, config, now)
  const tokens = pendingTrayTokens(state.idle, config, now)
  return {
    coins,
    tokens,
    coinsWorth: coins >= Math.max(1, config.stadium.collectPromptCoins),
    tokensWorth: tokens >= Math.max(1, config.cabinets.trayPromptTokens),
  }
}

/** Takes the coins that have piled up in the stadium. The pile fills at the level's rate, up to 8 hours' worth (12 with the Pass). */
export function collectStadium(ctx: FlowContext): FlowResult<{ coins: number }> {
  const { state, config, now } = ctx
  const coins = stadiumPile(state, config, now)
  if (coins < 1)
    throw new GameRuleError('empty', 'There is nothing to collect yet.')
  // Kept for a few minutes, so a rewarded ad can pay it again (see `applyAdReward`).
  const next = { ...state, coins: state.coins + coins, idle: { ...state.idle, stadiumCollectedAt: now }, ads: { ...state.ads, lastStadium: { at: now, coins } } }
  return { state: recordProgress(next, 'collectStadium'), ledger: [{ currency: 'coins', amount: coins, reason: 'stadium' }], extra: { coins } }
}

/**
 * Takes everything that filled while the player was away, in one tap: the stadium's coins and the arcade tray's
 * tokens, whichever have anything in them. The Club screen's Collect and Welcome back use it.
 */
export function collectIdle(ctx: FlowContext): FlowResult<{ coins: number, tokens: number }> {
  const { config, now } = ctx
  const hasCoins = stadiumPile(ctx.state, config, now) >= 1
  const hasTokens = pendingTrayTokens(ctx.state.idle, config, now) >= 1
  if (!hasCoins && !hasTokens)
    throw new GameRuleError('empty', 'There is nothing to collect yet.')
  let state = ctx.state
  const ledger: LedgerEntry[] = []
  let coins = 0
  let tokens = 0
  if (hasCoins) {
    const stadium = collectStadium({ ...ctx, state })
    state = stadium.state
    ledger.push(...(stadium.ledger ?? []))
    coins = stadium.extra!.coins
  }
  if (hasTokens) {
    const tray = collectTray({ ...ctx, state })
    state = tray.state
    ledger.push(...(tray.ledger ?? []))
    tokens = tray.extra!.tokens
  }
  return { state, ledger, extra: { coins, tokens } }
}

/** The next level of a stand, what it costs and how long it takes to build, or null when it is built in full. */
export function nextStandLevel(state: Pick<ClubState, 'idle'>, standIndex: number, config: GameConfig): { level: number, cost: number, coinsPerHour: number, buildMinutes: number } | null {
  const stand = config.stadium.stands[standIndex]
  const built = state.idle.stands[standIndex] ?? 0
  if (!stand || built >= stand.cost.length)
    return null
  return { level: built + 1, cost: stand.cost[built], coinsPerHour: stand.coinsPerHour[built], buildMinutes: stand.buildMinutes[built] ?? 0 }
}

/**
 * Builds a stand up one level, in the build slot it shares with the grounds' buildings: at once for the early levels,
 * later ones taking real time (`stands[].buildMinutes`). The pile is collected first. The stadium level (1 + every
 * stand level) goes up with it when the level is finished.
 */
export function upgradeStand(ctx: FlowContext, standId: string, seenLevel?: number): FlowResult<{ stand: string, level: number, cost: number, readyAt: number }> {
  const { state, config, now } = ctx
  const index = config.stadium.stands.findIndex(stand => stand.id === standId)
  if (index < 0)
    throw new GameRuleError('stand', 'There is no such stand.')
  const next = nextStandLevel(state, index, config)
  if (!next)
    throw new GameRuleError('max-level', `The ${config.stadium.stands[index].name} is built in full.`)
  checkSeen(next.level, seenLevel, `The ${config.stadium.stands[index].name} has been built up since. Here it is now.`)
  checkBuildSlot(state, config)
  const paid = payWithPile(state, next.cost, config, now)
  if (!paid)
    throw new GameRuleError('coins', `The next level costs ${next.cost.toLocaleString('en-GB')} coins.`)
  const ledger: LedgerEntry[] = [...paid.ledger, { currency: 'coins', amount: -next.cost, reason: 'stadium-upgrade', ref: `${standId}:${next.level}` }]
  return {
    state: startBuild(paid.state, { kind: 'stand', id: standId, level: next.level }, next.buildMinutes, config, now),
    ledger,
    extra: { stand: standId, level: next.level, cost: next.cost, readyAt: now + next.buildMinutes * 60_000 },
  }
}

/** The cheapest stand level to build next, for "upgrade the stadium" with no stand named; null when all are built. */
export function cheapestStand(state: Pick<ClubState, 'idle'>, config: GameConfig): string | null {
  let best: { id: string, cost: number } | null = null
  config.stadium.stands.forEach((stand, index) => {
    const next = nextStandLevel(state, index, config)
    if (next && (!best || next.cost < best.cost))
      best = { id: stand.id, cost: next.cost }
  })
  return (best as { id: string } | null)?.id ?? null
}

/** Upgrades the stadium: the cheapest stand level next (or the stand named). For callers from before stands. */
export function upgradeStadium(ctx: FlowContext, standId?: string, seenLevel?: number): FlowResult<{ stand: string, level: number, cost: number, readyAt: number }> {
  const id = standId ?? cheapestStand(ctx.state, ctx.config)
  if (!id)
    throw new GameRuleError('max-level', 'Your stadium is as big as it gets.')
  return upgradeStand(ctx, id, standId === undefined ? undefined : seenLevel)
}
