import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { LedgerEntry } from './flow'
import type { FixtureResult, LeagueState, LineupForMatch } from './league'
import type { WelcomeBackEvent } from './state'
import { dayIndex } from './advance'
import { assistantWarmup } from './grounds'
import { playDueFixtures } from './league'
import { takeMoments } from './moments'
import { addXp, bumpCount, recordGoal } from './progress'
import { applyPromotion } from './promotion'
import { activeSkills } from './skills'

export interface LeagueCatchUp {
  /**
   * The club with everything the matches brought except the league itself and the match coins: who played, Pass XP,
   * today's win goal, the live moment or banked Big Chances, and each promotion's trophy and rewards.
   */
  state: ClubState
  /** The league after the matches. The caller puts it on the club, with `coins`, when it is done with the old tier. */
  league: LeagueState
  /** Coins the matches paid. Not in `ledger`: the api records a match's coins from the stored fixture. */
  coins: number
  /** Promotions, then the matches played or skipped, then Big Chances banked, for the welcome-back summary. */
  events: WelcomeBackEvent[]
  /** What the promotions paid. */
  ledger: LedgerEntry[]
  /** The matches played, oldest first. */
  fixtures: FixtureResult[]
}

/**
 * Plays every league match due by `now` and settles what they bring. `syncClub` runs it on every visit; a match the
 * player kicks off runs it too, so a match pays and counts the same however it came to be played.
 */
export function catchUpLeague(input: { state: ClubState, lineup: LineupForMatch, clubId: string | number, config: GameConfig, now: number, secret?: string }): LeagueCatchUp {
  const { lineup, clubId, config, now, secret } = input
  let state = input.state
  const ledger: LedgerEntry[] = []
  const league = playDueFixtures({ league: state.league, lineup, clubId, config, now, secret, assistant: at => assistantWarmup(input.state, config, at) })
  // Who played: their skills count for the arcade, the stadium and Big Chances until the next match.
  if (league.results.length > 0)
    state = { ...state, played: { fixtureNo: league.results.at(-1)!.no, skills: activeSkills(lineup.players, config).map(({ id, level }) => ({ id, level })) } }

  const today = dayIndex(now, config)
  for (const match of league.results) {
    state = addXp(state, config.pass.xp.match + (match.result === 'win' ? config.pass.xp.win : 0), config)
    if (match.result !== 'win')
      continue
    // Every win counts over the club's life; only a win on today's date counts for today's goal: a match played last
    // Tuesday does not help on Friday.
    state = bumpCount(state, 'winMatches')
    if (dayIndex(match.kickoffAt, config) === today)
      state = recordGoal(state, 'winMatches')
  }

  const moments = takeMoments(state, league.results, clubId, config, now)
  state = moments.state

  const events: WelcomeBackEvent[] = []
  // Each promotion: a trophy, its rewards, and the title rewards on top for champions.
  for (const promotion of league.promotions) {
    const paid = applyPromotion(state, promotion, config)
    state = paid.state
    ledger.push(...paid.ledger)
    events.push({ type: 'promotion', tier: promotion.tier, rewards: paid.rewards, ...(promotion.champion ? { champion: true } : {}) })
  }
  if (league.results.length > 0 || league.skipped > 0) {
    const count = (result: FixtureResult['result']) => league.results.filter(match => match.result === result).length
    const promotions = league.results.map(match => match.promotedTo).filter((tier): tier is number => tier !== null)
    events.push({
      type: 'matches',
      played: league.results.length,
      won: count('win'),
      drawn: count('draw'),
      lost: count('loss'),
      coins: league.coins,
      skipped: league.skipped,
      promotedTo: promotions.length > 0 ? Math.max(...promotions) : null,
    })
  }
  if (moments.banked > 0)
    events.push({ type: 'chances', banked: moments.banked })

  return { state, league: league.league, coins: league.coins, events, ledger, fixtures: league.results }
}
