import type { ClubState } from './club-state'
import type { GameConfig, Reward } from './config'
import type { LedgerEntry } from './flow'
import { grantReward } from './progress'

/** A promotion: the tier reached, when, and whether the club went up top of the table (champions). */
export interface Promotion {
  tier: number
  at: number
  champion: boolean
}

/**
 * What going up pays, wherever it happens (a league match, or a Big Chance scored later): a trophy for the cabinet,
 * the promotion rewards, and the title rewards on top for champions. One place, so both paths pay the same.
 */
export function applyPromotion(state: ClubState, promotion: Promotion, config: GameConfig): { state: ClubState, ledger: LedgerEntry[], rewards: Reward[] } {
  const trophy = { tier: promotion.tier, at: promotion.at, ...(promotion.champion ? { champion: true } : {}) }
  let next: ClubState = { ...state, trophies: [...state.trophies, trophy] }
  const ledger: LedgerEntry[] = []
  const rewards = [...config.league.promotionRewards, ...(promotion.champion ? config.league.titleRewards : [])]
  for (const [index, reward] of rewards.entries()) {
    const title = index >= config.league.promotionRewards.length
    const paid = grantReward(next, reward, title ? 'title' : 'promotion', String(promotion.tier))
    next = paid.state
    ledger.push(...paid.ledger)
  }
  return { state: next, ledger, rewards }
}
