import type { ClubState, LedgerEntry } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { Outcome } from '../mutate-club'
import type { CaughtUp } from './caught-up'

type Currency = 'coins' | 'gems' | 'tokens'

const balanceOf = (state: ClubState, currency: Currency) => (currency === 'coins' ? state.coins : currency === 'gems' ? state.idle.gems : state.tokens)

/** Every coin and gem movement of a request: the catch-up's matches and daily gems, then its own and the action's. */
export function ledgerEntries<T>(caughtUp: CaughtUp, outcome: Outcome<T>): LedgerEntry[] {
  const ledger: LedgerEntry[] = []
  const matchCoins = caughtUp.fixtures.reduce((sum, fixture) => sum + fixture.coins, 0)
  if (matchCoins > 0)
    ledger.push({ currency: 'coins', amount: matchCoins, reason: 'matches', ref: `fixtures ${caughtUp.fixtures[0].no}-${caughtUp.fixtures.at(-1)!.no}` })
  for (const event of caughtUp.events) {
    if (event.type === 'gems')
      ledger.push({ currency: 'gems', amount: event.amount, reason: 'daily-gems' })
  }
  ledger.push(...(caughtUp.ledger ?? []), ...(outcome.ledger ?? []))
  return ledger
}

/** The ledger step of a save: one row per movement, each with the balance it left (from the state being saved). */
export async function writeLedger(req: PayloadRequest, ownerId: number | string, entries: readonly LedgerEntry[], state: ClubState) {
  for (const entry of entries) {
    await req.payload.create({
      collection: 'ledger',
      data: { owner: Number(ownerId), currency: entry.currency, amount: entry.amount, balance: balanceOf(state, entry.currency), reason: entry.reason, ref: entry.ref },
      depth: 0,
      overrideAccess: true,
      req,
    })
  }
}
