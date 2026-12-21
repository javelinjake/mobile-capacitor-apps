import type { ClubState, FixtureResult, MatchReport } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { GameInput, Outcome } from '../mutate-club'
import type { CaughtUp } from './caught-up'
import { DEBUT_NO, fixtureReportId, missedMatch, passedTrace, reviseMatchReport, settleCareers, settledReports, tieReports } from '@ld/pixel-pitch-core'
import { findReport, pruneReports, recentStoredReplays, storeReport, traceStoredReport } from '../reports'

/**
 * The reports and careers step of a save: saves the report of every match this request settled, with our side as it played: the catch-up's matches on the
 * line-up the club came back to, an action's own (the debut, a friendly) on the line-up it played. A match a played
 * chance changed gets its next revision. Then only the newest `matchday.history.keep` are kept, besides favourites.
 */
export async function settleReports<T>(req: PayloadRequest, ownerId: number | string, input: GameInput, outcome: Outcome<T>, caughtUp: CaughtUp, changed: FixtureResult[], state: ClubState): Promise<{ changed: boolean, state: ClubState }> {
  const { club, game } = input
  const { config, players } = game
  if (!config.matchday.switches.reports)
    return { changed: false, state }
  const look = { name: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary }
  // Matches settled here plan their replays away from the newest saved ones: read only when there are matches.
  const played = caughtUp.fixtures.length + (outcome.fixtures?.length ?? 0) > 0
  const recent = played ? await recentStoredReplays(req, ownerId) : []
  const reports: MatchReport[] = [
    ...outcome.reports ?? [],
    ...settledReports({
      look,
      recent,
      groups: [
        { fixtures: caughtUp.fixtures, state: input.state, cards: input.cards },
        { fixtures: outcome.fixtures ?? [], state: outcome.state, cards: outcome.cards ?? input.cards },
      ],
      players,
      config,
    }),
  ]
  // Cup ties played or decided, the catch-up's first. A decided tie revises the report saved when it was played.
  const ties = [...caughtUp.ties ?? [], ...outcome.ties ?? []]
  if (ties.length > 0) {
    const saved = new Map<string, MatchReport>()
    for (const item of ties) {
      if (item.kind === 'settled' && !saved.has(item.id)) {
        const doc = await findReport(req, ownerId, item.id)
        if (doc)
          saved.set(item.id, doc.report as unknown as MatchReport)
      }
    }
    reports.push(...tieReports(ties, { look, state: input.state, cards: input.cards, players, config, saved: id => saved.get(id) ?? null }))
  }
  // Every version written here, each with the one it replaces, in order: a match played and revised in one request
  // is credited for each step and written once. A match with no report (played before reports were kept, or pruned)
  // keeps its written report only: nothing is made up.
  const held = new Map<string, MatchReport | null>()
  const previous = async (id: string) => {
    if (!held.has(id))
      held.set(id, ((await findReport(req, ownerId, id))?.report ?? state.pendingReports?.[id] ?? null) as MatchReport | null)
    return held.get(id)!
  }
  const versions: Array<{ before: MatchReport | null, after: MatchReport }> = []
  for (const report of reports) {
    versions.push({ before: await previous(report.id), after: report })
    held.set(report.id, report)
  }
  for (const fixture of changed) {
    const id = fixtureReportId(fixture.no, DEBUT_NO).id
    const before = await previous(id)
    if (before) {
      const after = reviseMatchReport(before, fixture, config)
      versions.push({ before, after })
      held.set(id, after)
    }
  }
  // Careers from the same versions, in the same write as the club.
  const now = input.now
  const missed = new Set(caughtUp.fixtures.filter(fixture => missedMatch(fixture, config, now)).map(fixture => fixtureReportId(fixture.no, DEBUT_NO).id))
  const settled = settleCareers({ state, trophiesBefore: caughtUp.trophiesBefore ?? input.state.trophies, reports: versions, missed, config })
  for (const report of settled.reports)
    await storeReport(req, ownerId, report)
  // What the manager did in a moment, after any revision its goal made: one that ran out first.
  const traces = [
    ...(caughtUp.expired ? [{ fixtureNo: caughtUp.expired.fixtureNo, trace: passedTrace(caughtUp.expired, 'expired') }] : []),
    ...outcome.liveTraces ?? [],
  ]
  for (const { fixtureNo, trace } of traces)
    await traceStoredReport(req, ownerId, fixtureReportId(fixtureNo, DEBUT_NO).id, trace)
  if (settled.reports.length > 0)
    await pruneReports(req, ownerId, config)
  return { changed: settled.reports.length > 0 || traces.length > 0, state: settled.state }
}
