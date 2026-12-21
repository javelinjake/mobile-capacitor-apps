import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { LedgerEntry } from './flow'
import { pendingStadiumCoins } from './advance'
import { withPrestige } from './league'
import { playedValue } from './skills'

/**
 * The coins piled up in the stadium now: the pile, the climbing bonus (+2% a league past Floodlit League 2), and
 * Crowd favourite in the line-up that played the last league match. What collecting pays, and what the app shows.
 */
export function stadiumPile(state: Pick<ClubState, 'idle' | 'league' | 'played'>, config: GameConfig, now: number): number {
  return Math.floor(withPrestige(pendingStadiumCoins(state.idle, config, now), state.league.tier, config) * (1 + playedValue(state, 'crowdFavourite', config)))
}

/**
 * Pays for a build with the coins in hand and the stadium's pile, collected first so nothing is lost: a stand or a
 * building costs what it costs whichever the coins are sitting in. Null when the two together are not enough.
 */
export function payWithPile(state: ClubState, cost: number, config: GameConfig, now: number): { state: ClubState, ledger: LedgerEntry[] } | null {
  const pile = stadiumPile(state, config, now)
  if (state.coins + pile < cost)
    return null
  return {
    state: pile > 0 ? { ...state, coins: state.coins + pile - cost, idle: { ...state.idle, stadiumCollectedAt: now } } : { ...state, coins: state.coins - cost },
    ledger: pile > 0 ? [{ currency: 'coins', amount: pile, reason: 'stadium' }] : [],
  }
}
