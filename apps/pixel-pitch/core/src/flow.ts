import type { OwnedCard } from './cards'
import type { Player } from './catalogue'
import type { ClubState, PlayerLookup } from './club'
import type { GameConfig } from './config'
import type { TieNews } from './tie-news'

export interface LedgerEntry {
  currency: 'coins' | 'gems' | 'tokens'
  /** Positive for a gain, negative for a spend. */
  amount: number
  reason: string
  ref?: string
}

export type CardSource = 'starter' | 'pack' | 'merge' | 'arcade'

/** What a game action needs to know. The api builds it from the database, the mock from the browser's copy. */
export interface FlowContext {
  state: ClubState
  cards: readonly OwnedCard[]
  catalogue: readonly Player[]
  players: PlayerLookup
  config: GameConfig
  clubId: string | number
  now: number
  /**
   * Server only: mixed into the seeds of the rolls a player must not be able to work out beforehand (packs, league
   * matches, friendlies). See `rollKey`. The offline mock and the tests have none.
   */
  secret?: string
}

/**
 * What a club's secret rolls are seeded from. A seed made only of the club id and a counter can be worked out by
 * anyone who has the app's code: they could look at the next pack before choosing which kind to buy, or try every
 * lineup against the next match. So the server adds a secret that the app never sees, and a new one each time the
 * club is saved, because the seed hash is small enough to search. With no secret this is the club id, as before.
 */
export const rollKey = (clubId: string | number, secret?: string): string | number => (secret ? `${secret}:${clubId}` : clubId)

/** What a game action decided. The api writes it in one transaction; the mock keeps it in the browser. */
export interface FlowResult<T = undefined> {
  state: ClubState
  /** The squad afterwards, if it changed. Ids starting with `NEW_CARD_PREFIX` are new cards. */
  cards?: OwnedCard[]
  /** Where new cards came from. */
  source?: CardSource
  ledger?: LedgerEntry[]
  /** Knockout ties played or decided, for their match reports (`tieReports`). */
  ties?: TieNews[]
  /** Extra information for the answer (a mini-game's score, what a claim paid). */
  extra?: T
}
