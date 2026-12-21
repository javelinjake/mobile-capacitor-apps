import type { BuyCommand, EconomyState, Quantity, SettleMode, UpgradeId } from '../../src/baseline'
import { buy, DEFAULT_BALANCE, newEconomy, settle } from '../../src/baseline'

export const balance = DEFAULT_BALANCE

/**
 * A small mutable wrapper with the supplied model's method names, so the supplied tests read as they were written.
 * The rules underneath are the pure functions; this only keeps the latest state.
 */
export class Harness {
  state: EconomyState

  constructor(state: EconomyState = newEconomy(balance)) {
    this.state = state
  }

  advance(ms: number, mode: SettleMode = 'foreground'): [string, number][] {
    const result = settle(this.state, balance, ms, mode)
    this.state = result.state
    return result.events.map(event => [event.id, event.elapsed])
  }

  buy(id: UpgradeId, quantity: Quantity = 1): number {
    const command: BuyCommand = { id, quantity }
    const result = buy(this.state, balance, command)
    if (!result.ok)
      return 0
    this.state = result.state
    return result.count
  }
}
