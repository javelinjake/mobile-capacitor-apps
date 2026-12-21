import type { FavouriteResponse, HistoryFilter, MatchReport, ReportPage, SavedReport } from '@ld/pixel-pitch-core'
import type { Where } from 'payload'
import { defineAction } from '@ld/backend'
import { canFavourite, HISTORY_FILTERS, reportSummary } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { loadGame } from '../game/load'
import { lockClub } from '../game/mutate-club'
import { pruneReports } from '../game/reports'

// Reading a club's saved matches. Only the caller's own rows, through the collection's owner access as well as the
// `owner` filter. Reads only: no Idempotency-Key.

const PAGE_SIZE = 20
const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }

const isFilter = (value: unknown): value is HistoryFilter => typeof value === 'string' && (value === 'favourites' || value in HISTORY_FILTERS)

/** Body: `{ filter?, page? }`. A page of the club's saved matches, newest first. */
export const reportsAction = defineAction({
  path: '/game/reports',
  ...reads,
  handler: async (ctx) => {
    const filter = ctx.body.filter ?? 'all'
    const page = ctx.body.page ?? 1
    if (!isFilter(filter) || !Number.isInteger(page) || (page as number) < 1 || (page as number) > 50)
      throw new APIError('Send filter (all, league, cups, gauntlet, friendlies or favourites) and page.', 400)
    const where: Where[] = [{ owner: { equals: ctx.user.id } }]
    where.push(filter === 'favourites' ? { favourite: { equals: true } } : { competition: { in: [...HISTORY_FILTERS[filter]] } })
    const [found, { config }] = await Promise.all([
      ctx.payload.find({ collection: 'match-reports', where: { and: where }, sort: ['-playedAt', '-id'], limit: PAGE_SIZE, page: page as number, depth: 0, overrideAccess: false, user: ctx.user, req: ctx.req }),
      loadGame(ctx.payload),
    ])
    const body: ReportPage = {
      reports: found.docs.map(doc => reportSummary(doc.report as unknown as MatchReport, doc.favourite === true, config)),
      page: page as number,
      hasMore: found.hasNextPage,
    }
    return { body }
  },
})

/** Body: `{ id }`. One saved match, as it stands (its latest revision). */
export const reportAction = defineAction({
  path: '/game/reports/one',
  ...reads,
  handler: async (ctx) => {
    const id = ctx.body.id
    if (typeof id !== 'string' || id.length === 0 || id.length > 120)
      throw new APIError('Send id: the match report to read.', 400)
    const found = await ctx.payload.find({ collection: 'match-reports', where: { and: [{ owner: { equals: ctx.user.id } }, { reportId: { equals: id } }] }, limit: 1, depth: 0, overrideAccess: false, user: ctx.user, req: ctx.req })
    const doc = found.docs[0]
    if (!doc)
      throw new APIError('That match is no longer kept.', 404, { code: 'report-gone' }, true)
    const body: SavedReport = { report: doc.report as unknown as MatchReport, favourite: doc.favourite === true }
    return { body }
  },
})

/**
 * Body: `{ id, favourite }`. Pins a saved match for good, outside the rolling history, or unpins it (it then goes
 * the way of any other match). At most `matchday.history.favourites` at once: the club row is locked while they are
 * counted, so two at once cannot both take the last place. Pinning one already pinned changes nothing.
 */
export const favouriteAction = defineAction({
  path: '/game/reports/favourite',
  rateLimit: { limit: 60, windowMs: 60_000 },
  handler: async (ctx) => {
    const { id, favourite } = ctx.body
    if (typeof id !== 'string' || id.length === 0 || id.length > 120 || typeof favourite !== 'boolean')
      throw new APIError('Send id (the match) and favourite (true or false).', 400)
    const { config } = await loadGame(ctx.payload)
    if (!config.matchday.switches.history)
      throw new APIError('Favourites are not open yet.', 409, { code: 'history-off' }, true)
    await lockClub(ctx)
    const owner = { owner: { equals: ctx.user.id } }
    const found = await ctx.payload.find({ collection: 'match-reports', where: { and: [owner, { reportId: { equals: id } }] }, limit: 1, depth: 0, overrideAccess: false, user: ctx.user, req: ctx.req })
    const doc = found.docs[0]
    if (!doc)
      throw new APIError('That match is no longer kept.', 404, { code: 'report-gone' }, true)
    const counted = await ctx.payload.count({ collection: 'match-reports', where: { and: [owner, { favourite: { equals: true } }] }, overrideAccess: false, user: ctx.user, req: ctx.req })
    const body: FavouriteResponse = { id, favourite, favourites: counted.totalDocs, limit: config.matchday.history.favourites }
    if ((doc.favourite === true) === favourite)
      return { body }
    if (favourite && !canFavourite(counted.totalDocs, config))
      throw new APIError(`You can keep ${config.matchday.history.favourites} favourites. Unpin one first.`, 409, { code: 'favourites-full' }, true)
    await ctx.payload.update({ collection: 'match-reports', id: doc.id, data: { favourite }, depth: 0, overrideAccess: true, req: ctx.req })
    if (!favourite)
      await pruneReports(ctx.req, ctx.user.id, config)
    return { body: { ...body, favourites: counted.totalDocs + (favourite ? 1 : -1) } }
  },
})

export const reportActions = [reportsAction, reportAction, favouriteAction]
