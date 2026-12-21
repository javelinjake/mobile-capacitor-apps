import type { CareerMilestone } from './careers'
import type { ClubState } from './club-state'
import type { GameConfig, Reward } from './config'
import type { Build } from './grounds'
import type { FixtureResult } from './league'
import type { WelcomeBackEvent } from './state'

const MINUTE = 60_000

type CupEvent = Extract<WelcomeBackEvent, { type: 'cup' }>

/**
 * What happened to the club while the player was not looking, kept on the club until they have seen it. A catch-up's
 * answer reaches the app once, and any later answer replaces it, so news that lived only in that answer could be lost
 * (back on the Packs screen, open a pack, and the matches played while away were never shown). Kept here, it waits.
 */
export interface ClubNews {
  /** When news was last added. Seen clears only this version, so news added since is never cleared unseen. */
  at: number
  /** When the first unseen news arrived. */
  since: number
  /** The league matches in the news: fixture numbers `fromNo` to `toNo`. Null when no match is news. */
  matches: { fromNo: number, toNo: number, played: number, won: number, drawn: number, lost: number, coins: number, skipped: number } | null
  /** Each promotion, in order, with what it paid. */
  promotions: Array<{ tier: number, rewards: Reward[], champion?: boolean }>
  /** What the end of the season paid. */
  seasonEnd: Reward[]
  /** Cup ties played for the club, and where the run stands now. */
  cup: { cup: string, played: number, won: number, status: CupEvent['status'] } | null
  /** The return gift after days away. */
  comeback: { days: number, rewards: Reward[] } | null
  /** Big Chances banked from matches the player missed. */
  chances: number
  /** Builds finished while the player was away: a stand's or a building's new level. Absent on older news. */
  built?: Array<Pick<Build, 'kind' | 'id' | 'level'>>
  /** Career milestones reached in matches the player missed, one line a footballer and statistic (`foldMilestones`). */
  milestones?: CareerMilestone[]
}

/** Whether the player was away for a league match: it kicked off before the live window. Theirs to watch otherwise. */
export function missedMatch(fixture: Pick<FixtureResult, 'no' | 'kickoffAt'>, config: Pick<GameConfig, 'moments'>, now: number): boolean {
  return fixture.no >= 0 && fixture.kickoffAt < now - config.moments.liveWindowMinutes * MINUTE
}

const empty = (now: number): ClubNews => ({ at: now, since: now, matches: null, promotions: [], seasonEnd: [], cup: null, comeback: null, chances: 0, built: [] })

/**
 * Adds a catch-up to the club's news. A match is news when the player was not there for it: one kicked off in the live
 * window is theirs to watch (`takeMoments` gives it a live moment), and so is the promotion it brought. The day's gems
 * and the pack shelf are not news: they are on screen. Nothing new leaves the news as it was.
 */
export function addNews(state: ClubState, events: readonly WelcomeBackEvent[], fixtures: readonly FixtureResult[], config: GameConfig, now: number, built: readonly Build[] = []): ClubState {
  const missed = fixtures.filter(fixture => missedMatch(fixture, config, now))
  const liveTiers = new Set(fixtures.filter(fixture => !missed.includes(fixture)).map(fixture => fixture.promotedTo).filter(tier => tier !== null))
  const skipped = events.find(event => event.type === 'matches')?.skipped ?? 0
  const promotions = events.filter(event => event.type === 'promotion' && !liveTiers.has(event.tier)) as Array<Extract<WelcomeBackEvent, { type: 'promotion' }>>
  const seasonEnd = events.filter(event => event.type === 'season-end').flatMap(event => event.rewards)
  const cup = events.find(event => event.type === 'cup')
  const comeback = events.find(event => event.type === 'comeback')
  const chances = events.find(event => event.type === 'chances')?.banked ?? 0
  if (missed.length === 0 && skipped === 0 && promotions.length === 0 && seasonEnd.length === 0 && !cup && !comeback && chances === 0 && built.length === 0)
    return state

  const news = state.news ?? empty(now)
  const count = (result: FixtureResult['result']) => missed.filter(fixture => fixture.result === result).length
  let matches = news.matches
  if (missed.length > 0 || skipped > 0) {
    const before = matches ?? { fromNo: missed[0]?.no ?? state.league.fixtureNo, toNo: -1, played: 0, won: 0, drawn: 0, lost: 0, coins: 0, skipped: 0 }
    matches = {
      fromNo: before.played === 0 && missed.length > 0 ? missed[0]!.no : before.fromNo,
      toNo: missed.at(-1)?.no ?? before.toNo,
      played: before.played + missed.length,
      won: before.won + count('win'),
      drawn: before.drawn + count('draw'),
      lost: before.lost + count('loss'),
      coins: before.coins + missed.reduce((sum, fixture) => sum + fixture.coins, 0),
      skipped: before.skipped + skipped,
    }
  }
  return {
    ...state,
    news: {
      at: now,
      since: news.since,
      matches,
      promotions: [...news.promotions, ...promotions.map(({ tier, rewards, champion }) => ({ tier, rewards, ...(champion ? { champion } : {}) }))],
      seasonEnd: [...news.seasonEnd, ...seasonEnd],
      // The cup as it stands now, counting every tie played for the club since the news began.
      cup: cup ? { cup: cup.cup, status: cup.status, played: cup.played + (news.cup?.cup === cup.cup ? news.cup.played : 0), won: cup.won + (news.cup?.cup === cup.cup ? news.cup.won : 0) } : news.cup,
      comeback: comeback ? { days: comeback.days, rewards: [...(news.comeback?.rewards ?? []), ...comeback.rewards] } : news.comeback,
      chances: news.chances + chances,
      built: [...(news.built ?? []), ...built.map(({ kind, id, level }) => ({ kind, id, level }))],
    },
  }
}

/**
 * The player has seen the news that was added at `at`. Anything added since (by the same request's catch-up, or a
 * catch-up on another device) has a newer `at` and stays.
 */
export function markNewsSeen(state: ClubState, at: number): ClubState {
  return state.news && state.news.at === at ? { ...state, news: null } : state
}
