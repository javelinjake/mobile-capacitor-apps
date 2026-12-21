import type { CareerMilestone, TrophyCredit } from './careers'
import type { ClubState } from './club-state'
import type { GameConfig } from './config'
import type { MatchReport } from './match-report'
import { creditCareers, foldMilestones } from './careers'
import { addHighlights } from './club-highlights'
import { DEBUT_NO } from './club-state'
import { fixtureReportId } from './match-report'
import { groundDecor } from './projects'

// Where a request's saved reports meet the club's careers: the api and the offline game both call `settleCareers`
// with the reports they are about to save, in the same write as the club, so a career is never ahead of or behind
// the matches kept for it.

/**
 * The trophies won between two states of the cabinet, each with the side that won it: a cup with our starters in
 * the last cup tie saved, a league title with those in the last league match. A promotion that was not a title is
 * not a trophy here. With no such match among the reports, nobody is credited rather than a guess.
 */
export function trophyCredits(before: ClubState['trophies'], after: ClubState['trophies'], reports: readonly MatchReport[]): TrophyCredit[] {
  const deciding = (competitions: readonly string[]) => [...reports].reverse().find(report => competitions.includes(report.competition)) ?? null
  return after.slice(before.length).flatMap((trophy): TrophyCredit[] => {
    const kind = trophy.cup ? 'cup' : trophy.champion ? 'title' : null
    if (!kind)
      return []
    const report = deciding(kind === 'cup' ? ['cup'] : ['league'])
    const players = (report?.ours.players ?? []).flatMap(player => (player.playerId ? [{ playerId: player.playerId, name: player.name }] : []))
    return [{ kind, players, reportId: report?.id ?? null }]
  })
}

/** Each match once, as its last version: one saved twice in a request (played, then revised) is written once. */
const lastOf = (reports: readonly MatchReport[]) => [...new Map(reports.map(report => [report.id, report])).values()]

/** A report with the milestones reached in it, added to any it had (a revision keeps the first version's). */
function withMilestones(report: MatchReport, milestones: readonly CareerMilestone[]): MatchReport {
  const own = milestones.filter(milestone => milestone.reportId === report.id)
  if (own.length === 0)
    return report
  return { ...report, milestones: [...report.milestones ?? [], ...own] }
}

/**
 * Credits the careers for the reports a request is saving (each with the version it replaces) and the trophies it
 * won since `trophiesBefore`, and marks the milestones reached: on the report of the match that reached them, and in
 * the club's news for matches the player missed (`missed`, report ids), one line a footballer and statistic. With
 * careers switched off nothing changes.
 */
export function settleCareers(input: {
  state: ClubState
  trophiesBefore: ClubState['trophies']
  reports: ReadonlyArray<{ before: MatchReport | null, after: MatchReport }>
  missed: ReadonlySet<string>
  config: GameConfig
}): { state: ClubState, reports: MatchReport[], milestones: CareerMilestone[] } {
  const { config } = input
  let { state } = input
  // What was on show at the ground goes on each report as it is first saved, and stays through its revisions, so a
  // favourite keeps the decorations of the day it was played.
  const decor = groundDecor(state, config)
  const afters = input.reports.map(({ before, after }) => {
    const kept = before ? before.decor : decor
    return kept && kept.length > 0 ? { ...after, decor: kept } : after
  })
  if (config.matchday.switches.careers && config.matchday.switches.history && afters.some(report => report.competition !== 'friendly' && report.competition !== 'debut'))
    state = { ...state, highlights: addHighlights(state.highlights, afters, config) }
  if (!config.matchday.switches.careers)
    return { state, reports: lastOf(afters), milestones: [] }
  state = keepPendingReports(state, afters)
  const trophies = trophyCredits(input.trophiesBefore, state.trophies, afters)
  if (input.reports.length === 0 && trophies.length === 0)
    return { state, reports: lastOf(afters), milestones: [] }
  const credited = creditCareers({ careers: state.careers, reports: input.reports, trophies, config })
  const away = credited.milestones.filter(milestone => milestone.reportId !== null && input.missed.has(milestone.reportId))
  const news = state.news && away.length > 0 ? { ...state.news, milestones: foldMilestones([...state.news.milestones ?? [], ...away]) } : state.news
  return {
    state: { ...state, careers: credited.careers, news },
    reports: lastOf(afters).map(report => withMilestones(report, credited.milestones)),
    milestones: credited.milestones,
  }
}

/** Preserve career evidence for outstanding decisions even after visible history rolls over. */
export function keepPendingReports(state: ClubState, reports: readonly MatchReport[]): ClubState {
  const ticket = state.ticket?.kind === 'chance' ? state.ticket.chance : null
  const needed = new Set([...state.chances, state.live, ticket].flatMap(chance => chance ? [fixtureReportId(chance.fixtureNo, DEBUT_NO).id] : []))
  const previous = state.pendingReports ?? {}
  const pending = Object.fromEntries([...Object.values(previous), ...reports].filter(report => needed.has(report.id)).map(report => [report.id, report]))
  if (Object.keys(previous).length === Object.keys(pending).length && Object.keys(pending).every(id => pending[id] === previous[id]))
    return state
  return { ...state, pendingReports: pending }
}
