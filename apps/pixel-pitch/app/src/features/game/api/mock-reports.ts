import type { ClubState, FavouriteResponse, FixtureResult, GameConfig, HistoryFilter, LiveMomentTrace, MatchReport, ReplayHistory, ReportPage, SavedReport } from '@ld/pixel-pitch-core'
import { canFavourite, DEBUT_NO, fixtureReportId, HISTORY_FILTERS, recentReplays, reportsToPrune, reportSummary, reviseMatchReport, settleCareers, withLiveTrace } from '@ld/pixel-pitch-core'
import { mockStorage } from '@/lib/platform/mock-storage'
import { mockUserKey } from './mock-keys'

// The offline game's saved match reports, kept as the api keeps them: one per match, the newest
// `matchday.history.keep` besides favourites, and a played chance's change saved as the next revision.

const PAGE_SIZE = 20
const key = () => mockUserKey('reports')

function loadReports(): SavedReport[] {
  return JSON.parse(mockStorage().getItem(key()) ?? '[]') as SavedReport[]
}

function saveReports(rows: SavedReport[], config: GameConfig) {
  const doomed = new Set(reportsToPrune(rows.map(row => ({ id: row.report.id, playedAt: row.report.playedAt, favourite: row.favourite })), config.matchday.history.keep).map(row => row.id))
  mockStorage().setItem(key(), JSON.stringify(rows.filter(row => !doomed.has(row.report.id))))
}

/**
 * Saves the reports of the matches a request settled, and the next revision of any a played chance changed, and
 * credits the careers from the same versions (`settleCareers`), as the api does. Answers whether anything was saved
 * and the club state with its careers.
 */
export function storeMockReports(input: {
  reports: readonly MatchReport[]
  changed: readonly FixtureResult[]
  config: GameConfig
  state: ClubState
  trophiesBefore?: ClubState['trophies']
  missed?: ReadonlySet<string>
  traces?: ReadonlyArray<{ fixtureNo: number, trace: LiveMomentTrace }>
}): { changed: boolean, state: ClubState } {
  const { reports, changed, config, state, traces = [] } = input
  if (!config.matchday.switches.reports || (reports.length === 0 && changed.length === 0 && traces.length === 0))
    return { changed: false, state }
  const rows = new Map(loadReports().map(row => [row.report.id, row]))
  const versions: Array<{ before: MatchReport | null, after: MatchReport }> = []
  const held = new Map<string, MatchReport | null>()
  const previous = (id: string) => (held.has(id) ? held.get(id)! : rows.get(id)?.report ?? state.pendingReports?.[id] ?? null)
  for (const report of reports) {
    versions.push({ before: previous(report.id), after: report })
    held.set(report.id, report)
  }
  for (const fixture of changed) {
    const id = fixtureReportId(fixture.no, DEBUT_NO).id
    const before = previous(id)
    if (before) {
      const after = reviseMatchReport(before, fixture, config)
      versions.push({ before, after })
      held.set(id, after)
    }
  }
  const settled = settleCareers({ state, trophiesBefore: input.trophiesBefore ?? state.trophies, reports: versions, missed: input.missed ?? new Set(), config })
  for (const report of settled.reports)
    rows.set(report.id, { report, favourite: rows.get(report.id)?.favourite ?? false })
  // What the manager did in a moment, after any revision its goal made.
  for (const { fixtureNo, trace } of traces) {
    const id = fixtureReportId(fixtureNo, DEBUT_NO).id
    const row = rows.get(id)
    if (row)
      rows.set(id, { ...row, report: withLiveTrace(row.report, trace) })
  }
  saveReports([...rows.values()], config)
  return { changed: true, state: settled.state }
}

/** The replays of the newest saved matches, newest first, as the api reads them before planning the next. */
export function mockRecentReplays(count = 3): ReplayHistory['recent'] {
  const newest = loadReports().map(row => row.report).sort((a, b) => b.playedAt - a.playedAt).slice(0, count)
  return recentReplays(newest)
}

export function mockReportPage(filter: HistoryFilter, page: number, config: GameConfig): ReportPage {
  const rows = loadReports()
    .filter(row => (filter === 'favourites' ? row.favourite : (HISTORY_FILTERS[filter] as readonly string[]).includes(row.report.competition)))
    .sort((a, b) => b.report.playedAt - a.report.playedAt || b.report.id.localeCompare(a.report.id))
  const start = (page - 1) * PAGE_SIZE
  return { reports: rows.slice(start, start + PAGE_SIZE).map(row => reportSummary(row.report, row.favourite, config)), page, hasMore: rows.length > start + PAGE_SIZE }
}

/**
 * Pins or unpins a saved match, as the api does: null when it is no longer kept, `full` when there is no room for
 * another favourite.
 */
export function setMockFavourite(id: string, favourite: boolean, config: GameConfig): FavouriteResponse | null | 'full' {
  const rows = loadReports()
  const row = rows.find(entry => entry.report.id === id)
  if (!row)
    return null
  const favourites = rows.filter(entry => entry.favourite).length
  const limit = config.matchday.history.favourites
  if (row.favourite === favourite)
    return { id, favourite, favourites, limit }
  if (favourite && !canFavourite(favourites, config))
    return 'full'
  saveReports(rows.map(entry => (entry === row ? { ...entry, favourite } : entry)), config)
  return { id, favourite, favourites: favourites + (favourite ? 1 : -1), limit }
}

export function mockReport(id: string): SavedReport | null {
  return loadReports().find(row => row.report.id === id) ?? null
}
