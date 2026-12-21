import type { LookKind } from './config-shop'
import type { FlowContext, FlowResult } from './flow'
import { GameRuleError } from './errors'

/** Buys a coin look (`cosmetics.coinLooks`) once, and wears it at once. */
export function buyLook(ctx: FlowContext, lookId: string): FlowResult<{ lookId: string }> {
  const { state, config } = ctx
  const look = config.cosmetics.coinLooks.find(entry => entry.id === lookId)
  if (!look)
    throw new GameRuleError('look', 'There is no such look.')
  if (state.look.owned.includes(lookId))
    throw new GameRuleError('owned', 'You have that already.')
  if (state.coins < look.coins)
    throw new GameRuleError('coins', `${look.name} costs ${look.coins.toLocaleString('en-GB')} coins.`)
  return {
    state: { ...state, coins: state.coins - look.coins, look: { ...state.look, owned: [...state.look.owned, lookId], [look.kind]: lookId } },
    ledger: [{ currency: 'coins', amount: -look.coins, reason: 'look', ref: lookId }],
    extra: { lookId },
  }
}

/** Wears a look the club owns, or takes off the one of that kind (`lookId` null). */
export function wearLook(ctx: FlowContext, kind: LookKind, lookId: string | null): FlowResult {
  const { state, config } = ctx
  if (lookId !== null) {
    const look = config.cosmetics.coinLooks.find(entry => entry.id === lookId)
    if (!look || look.kind !== kind)
      throw new GameRuleError('look', 'There is no such look.')
    if (!state.look.owned.includes(lookId))
      throw new GameRuleError('not-owned', 'Buy that look first.')
  }
  return { state: { ...state, look: { ...state.look, [kind]: lookId } } }
}
