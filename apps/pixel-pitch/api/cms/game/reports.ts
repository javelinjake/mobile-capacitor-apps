import type { GameConfig, LiveMomentTrace, MatchReport, ReplayHistory } from '@ld/pixel-pitch-core'
import type { PayloadRequest } from 'payload'
import type { MatchReport as MatchReportDoc } from '../../payload-types'
import { assertBulk } from '@ld/backend'
import { recentReplays, reportsToPrune, withLiveTrace } from '@ld/pixel-pitch-core'

// Saved match reports (`match-reports`): written only here, inside the action that settles the match, so a report is
// never saved for a match that was not, and a retry of the same action finds the row it wrote.

const COLLECTION = 'match-reports'

/** The row's columns from a report: its summary beside the report itself. */
function columns(report: MatchReport) {
  return {
    reportId: report.id,
    competition: report.competition,
    revision: report.revision,
    playedAt: report.playedAt,
    opponent: report.theirs.name,
    goalsFor: report.score[0],
    goalsAgainst: report.score[1],
    result: report.result,
    report: report as unknown as Record<string, unknown>,
  }
}

export async function findReport(req: PayloadRequest, ownerId: number | string, reportId: string): Promise<MatchReportDoc | null> {
  const found = await req.payload.find({ collection: COLLECTION, where: { and: [{ owner: { equals: ownerId } }, { reportId: { equals: reportId } }] }, limit: 1, depth: 0, overrideAccess: true, req })
  return found.docs[0] ?? null
}

/** The replays of the newest saved matches, newest first: what the next match's replays should not repeat. */
export async function recentStoredReplays(req: PayloadRequest, ownerId: number | string, count = 3): Promise<ReplayHistory['recent']> {
  const found = await req.payload.find({ collection: COLLECTION, where: { owner: { equals: ownerId } }, sort: '-playedAt', limit: count, depth: 0, overrideAccess: true, req })
  return recentReplays(found.docs.map(doc => doc.report as unknown as MatchReport))
}

/** Saves a match's report. A match saved before keeps its row (and its favourite) and takes this report. */
export async function storeReport(req: PayloadRequest, ownerId: number | string, report: MatchReport): Promise<void> {
  const found = await findReport(req, ownerId, report.id)
  if (found)
    await req.payload.update({ collection: COLLECTION, id: found.id, data: columns(report), depth: 0, overrideAccess: true, req })
  else
    await req.payload.create({ collection: COLLECTION, data: { owner: Number(ownerId), ...columns(report) }, depth: 0, overrideAccess: true, req })
}

/** Keeps the newest `matchday.history.keep` reports that are not favourites, and deletes the rest. */
/** Puts what the manager did in a moment on its match's report, as the next revision. Nothing when it is not kept. */
export async function traceStoredReport(req: PayloadRequest, ownerId: number | string, reportId: string, trace: LiveMomentTrace): Promise<void> {
  const found = await findReport(req, ownerId, reportId)
  if (found)
    await storeReport(req, ownerId, withLiveTrace(found.report as unknown as MatchReport, trace))
}

export async function pruneReports(req: PayloadRequest, ownerId: number | string, config: GameConfig): Promise<void> {
  const { keep } = config.matchday.history
  const older = await req.payload.find({
    collection: COLLECTION,
    where: { and: [{ owner: { equals: ownerId } }, { favourite: { not_equals: true } }] },
    sort: ['-playedAt', '-id'],
    limit: keep + 200,
    page: 1,
    select: { playedAt: true },
    depth: 0,
    overrideAccess: true,
    req,
  })
  const doomed = reportsToPrune(older.docs.map(doc => ({ id: doc.id, playedAt: doc.playedAt })), keep).map(row => row.id)
  if (doomed.length === 0)
    return
  assertBulk(await req.payload.delete({ collection: COLLECTION, where: { id: { in: doomed } }, depth: 0, overrideAccess: true, req }), 'Pruning match reports')
}
