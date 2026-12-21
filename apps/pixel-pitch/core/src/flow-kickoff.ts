import type { FlowContext, FlowResult, LedgerEntry } from './flow'
import type { FixtureResult } from './league'
import { dayIndex } from './advance'
import { lineupForMatch } from './club'
import { catchUpLeague } from './club-league'
import { GameRuleError } from './errors'
import { bump, usedToday } from './flow-packs'
import { spendGems } from './flow-shop'
import { rampStart } from './league-schedule'
import { bumpCount } from './progress'

/** Whether the next league match can be kicked off now for free: in the opening run, before the first promotion. */
export function kickoffIsFree(state: FlowContext['state'], config: FlowContext['config']): boolean {
  return state.league.tier === 1 && state.league.rampFrom === undefined && state.league.fixtureNo < rampStart(state.league, config)
}

/** What kicking off the next league match now would cost: free in the opening run, else gems while today's allow. */
export function kickoffPrice(state: FlowContext['state'], config: FlowContext['config'], now: number): { free: boolean, gems: number, left: number } {
  if (kickoffIsFree(state, config))
    return { free: true, gems: 0, left: Number.POSITIVE_INFINITY }
  return { free: false, gems: config.shop.gems.kickoffNow, left: Math.max(0, config.league.kickoffsPerDay - usedToday(state.kickoffs, dayIndex(now, config))) }
}

/**
 * Plays the next league match now instead of at its kick-off time. In the opening run the player sets the pace, so
 * it is free; after it, a few a day can be brought forward with gems. The match is played and paid exactly as one on
 * the timer (`catchUpLeague`), and the timer starts again from it: the next one is the usual gap after.
 *
 * `quote` is what the player was shown: the league match (`fixtureNo`, before it is played) and its price in gems.
 * If the timer or another device has played that match, or the price has gone up, it is refused, so the player is
 * never charged for something they were not shown. The api always sends it.
 */
export interface KickoffQuote {
  fixtureNo: number
  gems: number
}

export function kickOffNow(ctx: FlowContext, quote?: KickoffQuote): FlowResult<{ fixture: FixtureResult, gems: number }> {
  const { cards, players, config, clubId, now, secret } = ctx
  let state = ctx.state
  const lineup = lineupForMatch(state, cards, players, config)
  if (lineup.players.every(player => player === null))
    throw new GameRuleError('no-lineup', 'Pick at least one player to kick off.')

  const price = kickoffPrice(state, config, now)
  if (quote && quote.fixtureNo !== state.league.fixtureNo)
    throw new GameRuleError('kickoff-changed', 'That match has already been played. Look at the next one before kicking off.')
  if (quote && !price.free && price.gems > quote.gems)
    throw new GameRuleError('kickoff-price-changed', `Kicking off now costs ${price.gems} gems now. Look again before kicking off.`)
  const ledger: LedgerEntry[] = []
  if (!price.free) {
    if (price.left <= 0)
      throw new GameRuleError('daily-limit', 'No more matches can be brought forward today. The next kicks off on time.')
    const paid = spendGems(state, price.gems, 'kickoff-now', String(state.league.fixtureNo))
    state = { ...paid.state, kickoffs: bump(state.kickoffs, dayIndex(now, config)) }
    ledger.push(...paid.ledger)
  }

  // A warm-up started for this match and not finished is let go: the match will not wait for it.
  if (state.ticket?.kind === 'warmup')
    state = { ...state, ticket: null }
  const played = catchUpLeague({ state: { ...state, league: { ...state.league, nextKickoffAt: now } }, lineup, clubId, config, now, secret })
  const fixture = played.fixtures[0]
  if (!fixture)
    throw new GameRuleError('no-match', 'There is no match to kick off.')
  ledger.push({ currency: 'coins', amount: played.coins, reason: 'matches', ref: `fixtures ${fixture.no}-${fixture.no}` }, ...played.ledger)
  return {
    state: bumpCount({ ...played.state, league: played.league, coins: played.state.coins + played.coins }, 'kickoffs'),
    ledger,
    extra: { fixture, gems: price.gems },
  }
}
