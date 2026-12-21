import type { ActionContext } from '@ld/backend'
import type { GauntletBoardRow, GauntletLadderId, GauntletLadderView, GauntletMatch, GauntletRun, GauntletSettled, GauntletView, LedgerEntry, Reward, TieNews } from '@ld/pixel-pitch-core'
import type { Where } from 'payload'
import type { GauntletRun as GauntletRunDoc } from '../../payload-types'
import { defineAction, serverNow } from '@ld/backend'
import { checkGauntletOneAtATime, finishGauntletMatch, GAUNTLET_LADDERS, gauntletOpen, gauntletPodium, gauntletTheme, gauntletWeek, kickOffGauntlet, nextCupWeekStart, normaliseGauntletRun, startGauntletWeek } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { membershipsOf, membersOf, relId } from '../crew/crew-data'
import { loadGame } from '../game/load'
import { findClub, flowContext, mutateClub, readState } from '../game/mutate-club'

// The Gauntlet: three weekly ladders of matches against made-up sides a little stronger every rung. A club's week on a
// ladder is a `gauntlet-runs` row, written only here and only in the same transaction as the club. Kick off decides
// the match from a seed with the server's secret in it; finish is accepted only once the match's playing time has
// passed on the server clock, and the moment it brings can add one goal. A finish names its match: a rung pays the
// first time it is won in a week (the run moves past it, and a later finish for that match is refused, whatever match
// is in play by then). A club plays one match at a time across all its ladders, checked under the club's lock. The
// first kick-off of a week starts the run: last week's match left at full time is settled first (it counts towards
// last week's best), then the head start pays the rungs it skips, and last week's podium gives its badge.

// About one match a minute when played by hand; a script cannot go faster than the match clock anyway.
const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }
const BOARD_SIZE = 50

const isLadder = (value: unknown): value is GauntletLadderId => typeof value === 'string' && (GAUNTLET_LADDERS as readonly string[]).includes(value)

function toRun(doc: GauntletRunDoc): GauntletRun {
  return normaliseGauntletRun({
    week: doc.week,
    ladder: doc.ladder as GauntletLadderId,
    rung: doc.rung,
    start: doc.start,
    winless: doc.winless,
    played: doc.played,
    clearedAt: doc.clearedAt ?? null,
    match: (doc.match ?? null) as unknown as GauntletMatch | null,
    last: (doc.last ?? null) as unknown as GauntletSettled | null,
  })
}

/** The columns a run writes: the run itself, and `best` for the tables. */
function runColumns(run: GauntletRun) {
  return {
    rung: run.rung,
    start: run.start,
    best: run.rung - 1,
    winless: run.winless,
    played: run.played,
    clearedAt: run.clearedAt,
    match: run.match as unknown as Record<string, unknown> | null,
    last: (run.last ?? null) as unknown as Record<string, unknown> | null,
  }
}

async function runOf(ctx: ActionContext, owner: number | string, week: number, ladder: GauntletLadderId): Promise<GauntletRunDoc | null> {
  const found = await ctx.payload.find({ collection: 'gauntlet-runs', where: { and: [{ owner: { equals: owner } }, { week: { equals: week } }, { ladder: { equals: ladder } }] }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs[0] ?? null
}

/** The club's runs this week and last, on every ladder: where a match can still be in play. */
async function recentRuns(ctx: ActionContext, week: number): Promise<GauntletRunDoc[]> {
  const found = await ctx.payload.find({ collection: 'gauntlet-runs', where: { and: [{ owner: { equals: ctx.user.id } }, { week: { greater_than_equal: week - 1 } }] }, limit: 20, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs
}

/** A run's place on its week's table, or null before it has cleared a rung: one more than the runs ahead of it. */
async function rankOf(ctx: ActionContext, doc: GauntletRunDoc): Promise<number | null> {
  if (doc.best < 1)
    return null
  const ahead: Where[] = [{ best: { greater_than: doc.best } }]
  if (doc.clearedAt !== null && doc.clearedAt !== undefined)
    ahead.push({ and: [{ best: { equals: doc.best } }, { clearedAt: { less_than: doc.clearedAt } }] })
  const { totalDocs } = await ctx.payload.count({ collection: 'gauntlet-runs', where: { and: [{ week: { equals: doc.week } }, { ladder: { equals: doc.ladder } }, { or: ahead }] }, overrideAccess: true, req: ctx.req })
  return totalDocs + 1
}

const ownerOf = (doc: GauntletRunDoc) => (typeof doc.owner === 'object' && doc.owner !== null ? doc.owner.id : doc.owner)

/** Rows as a table: public parts only, best first, then whoever got there first. */
function tableOf(docs: readonly GauntletRunDoc[], me: number): GauntletBoardRow[] {
  return [...docs]
    .filter(doc => doc.best > 0)
    .sort((a, b) => b.best - a.best || (a.clearedAt ?? Number.MAX_SAFE_INTEGER) - (b.clearedAt ?? Number.MAX_SAFE_INTEGER))
    .map((doc, index) => ({ rank: index + 1, clubName: doc.clubName, crest: Number(doc.crest), kitPrimary: doc.kitPrimary, kitSecondary: doc.kitSecondary, best: doc.best, you: Number(ownerOf(doc)) === me }))
}

function ladderOf(body: Record<string, unknown>): GauntletLadderId {
  if (!isLadder(body.ladder))
    throw new APIError(`Send ladder: one of ${GAUNTLET_LADDERS.join(', ')}.`, 400)
  return body.ladder
}

/** Body: `{ ladder, formation, lineup }`, card ids in slot order. The line-up must meet the ladder's rule. */
export const kickOffGauntletAction = defineAction({
  path: '/game/gauntlet/kickoff',
  ...limits,
  handler: async (ctx) => {
    const ladder = ladderOf(ctx.body)
    const { formation, lineup } = ctx.body
    if (typeof formation !== 'string' || !Array.isArray(lineup) || lineup.some(id => id !== null && typeof id !== 'string'))
      throw new APIError('Send formation and lineup.', 400)
    return {
      body: await mutateClub(ctx, async (input) => {
        const { config } = input.game
        const week = gauntletWeek(input.now, config)
        // Under the club's lock (taken before this runs), so two kick-offs at once see each other's match.
        const recent = await recentRuns(ctx, week)
        checkGauntletOneAtATime(recent.map(toRun), ladder, week, input.now)
        let doc = recent.find(row => row.week === week && row.ladder === ladder) ?? null
        let state = input.state
        const ledger: LedgerEntry[] = []
        const rewards: Reward[] = []
        const ties: TieNews[] = []
        if (!doc) {
          // The week's first match on this ladder. Last week's match left at full time is settled first, at its base
          // result, so it counts towards last week's best before the head start and the podium are worked out.
          let last = recent.find(row => row.week === week - 1 && row.ladder === ladder) ?? null
          if (last?.match) {
            const leftover = finishGauntletMatch({ ...flowContext(input), state }, toRun(last), null)
            state = leftover.state
            ledger.push(...(leftover.ledger ?? []))
            ties.push(...(leftover.ties ?? []))
            rewards.push(...leftover.extra!.rewards)
            last = await ctx.payload.update({ collection: 'gauntlet-runs', id: last.id, data: runColumns(leftover.extra!.run), depth: 0, overrideAccess: true, req: ctx.req })
          }
          // Then start the run (the head start pays the rungs it skips), and give last week's podium badge.
          const started = startGauntletWeek({ ...flowContext(input), state }, ladder, last?.best ?? 0)
          state = started.state
          ledger.push(...(started.ledger ?? []))
          rewards.push(...started.extra!.rewards)
          if (last)
            state = gauntletPodium(state, await rankOf(ctx, last), last.best, config)
          const { club } = input
          doc = await ctx.payload.create({
            collection: 'gauntlet-runs',
            data: { owner: Number(ctx.user.id), week, ladder, clubName: club.name, crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary, ...runColumns(started.extra!.run) },
            depth: 0,
            overrideAccess: true,
            req: ctx.req,
          })
        }
        const kicked = kickOffGauntlet({ ...flowContext(input), state }, toRun(doc), formation, lineup as Array<string | null>)
        await ctx.payload.update({ collection: 'gauntlet-runs', id: doc.id, data: runColumns(kicked.extra!.run), depth: 0, overrideAccess: true, req: ctx.req })
        const { settled } = kicked.extra!
        return {
          state: kicked.state,
          ledger: [...ledger, ...(kicked.ledger ?? [])],
          ties: [...ties, ...(kicked.ties ?? [])],
          extra: { run: kicked.extra!.run, match: kicked.extra!.match, settled, rewards: [...rewards, ...(settled?.rewards ?? [])] },
        }
      }),
    }
  },
})

/**
 * Body: `{ ladder, matchId, week, taps }`. Finishes the match `matchId` once its time has passed: `taps` is the
 * moment's play (null when it was not taken). `week` is the week the match was kicked off in (`GauntletMatch.week`),
 * so a match that ran over Monday midnight still finishes on its own run. A finish for a match that is no longer the
 * one in play is refused (`gauntlet-match-settled` when it was the last one settled: its result is on the run), and
 * never settles a later match. The app keeps one Idempotency-Key per match, so a retry after a lost answer is given
 * the first answer again. Both are required: an app from before match ids (a development build only; none reached a
 * store) is told to update with `gauntlet-update-app` and its match is left for the next kick-off to settle.
 */
export const finishGauntletAction = defineAction({
  path: '/game/gauntlet/finish',
  ...limits,
  handler: async (ctx) => {
    const ladder = ladderOf(ctx.body)
    const { matchId, week } = ctx.body
    if (matchId === undefined && week === undefined)
      throw new APIError('Update Pixel Pitch to finish this Gauntlet match.', 426, { code: 'gauntlet-update-app' }, true)
    if (typeof matchId !== 'string' || matchId.length === 0 || matchId.length > 100 || !Number.isInteger(week))
      throw new APIError('Send matchId and week: the match being finished and the week it kicked off in.', 400)
    return {
      body: await mutateClub(ctx, async (input) => {
        const doc = await runOf(ctx, ctx.user.id, week as number, ladder)
        if (!doc)
          throw new APIError('There is no Gauntlet match being played.', 400, { code: 'gauntlet-no-match' }, true)
        const finished = finishGauntletMatch(flowContext(input), toRun(doc), ctx.body.taps ?? null, matchId)
        await ctx.payload.update({ collection: 'gauntlet-runs', id: doc.id, data: runColumns(finished.extra!.run), depth: 0, overrideAccess: true, req: ctx.req })
        return finished
      }),
    }
  },
})

/** The club's crew-mates (itself included) now, or null outside a crew. */
async function crewOwners(ctx: ActionContext): Promise<number[] | null> {
  const active = (await membershipsOf(ctx, ctx.user.id)).find(row => row.status === 'member' && !row.leftAt)
  if (!active)
    return null
  const members = await membersOf(ctx, relId(active.crew as never) as number)
  return members.map(row => Number(relId(row.owner as never)))
}

/**
 * The week: the theme, when it resets, and each ladder: the club's run, last week's best (for the head start) and the
 * tables, Everyone and Crew. Only public parts of other clubs.
 */
export const gauntletViewAction = defineAction({
  path: '/game/gauntlet',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const now = serverNow(ctx.req)
    const { config } = game
    const week = gauntletWeek(now, config)
    const me = Number(ctx.user.id)
    const [club, crew] = await Promise.all([findClub(ctx), crewOwners(ctx)])
    const tier = club ? readState(club, config).league.tier : 0
    const ladders: GauntletLadderView[] = await Promise.all(GAUNTLET_LADDERS.map(async (ladder) => {
      const where = (more: Where[]): Where => ({ and: [{ week: { equals: week } }, { ladder: { equals: ladder } }, { best: { greater_than: 0 } }, ...more] })
      const [mine, last, top, mates] = await Promise.all([
        runOf(ctx, me, week, ladder),
        runOf(ctx, me, week - 1, ladder),
        ctx.payload.find({ collection: 'gauntlet-runs', where: where([]), sort: ['-best', 'clearedAt'], limit: BOARD_SIZE, depth: 0, overrideAccess: true, req: ctx.req }),
        crew ? ctx.payload.find({ collection: 'gauntlet-runs', where: where([{ owner: { in: crew } }]), limit: 500, depth: 0, overrideAccess: true, req: ctx.req }) : null,
      ])
      return {
        ladder,
        run: mine ? toRun(mine) : null,
        lastWeekBest: last?.best ?? 0,
        lastWeekRun: last ? toRun(last) : null,
        board: tableOf(top.docs, me),
        crew: mates ? tableOf(mates.docs, me) : null,
        rank: mine ? await rankOf(ctx, mine) : null,
      }
    }))
    const body: GauntletView = { week, open: gauntletOpen(tier, config), theme: gauntletTheme(week, config), resetsAt: nextCupWeekStart(now, config), ladders, now }
    return { body }
  },
})

export const gauntletActions = [gauntletViewAction, kickOffGauntletAction, finishGauntletAction]
