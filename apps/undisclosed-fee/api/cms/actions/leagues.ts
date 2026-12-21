import type { ActionContext } from '@ld/backend'
import type { LeaguePreview, LeaguesResponse, LeagueSummary } from '@ld/undisclosed-fee-core'
import type { LeagueDoc } from '../leagues/data'
import { createInviteCode, defineAction, findByInviteCode, joinGroup, leaveGroup, lockRows, serverNow } from '@ld/backend'
import { compareNames, gameDay, rankDay } from '@ld/undisclosed-fee-core'
import { slugify } from '@ld/utils/string/slugify'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { LEAGUE_GROUP } from '../collections/leagues'
import { leagueOf, leaguesByIds, membersOf, myMemberships, refuse, requireLeague, totalsFor } from '../leagues/data'
import { loadQuiz } from '../quiz/load'
import { me } from '../quiz/play-store'

// Leagues: start one, preview and join one from an invite link, leave, rename, remove a member, and the list. A
// player needs a display name before they can be in a league, so mates know who is who.

const moves = { rateLimit: { limit: 12, windowMs: 3_600_000 } }
const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const all = { depth: 0, overrideAccess: true } as const

async function requireName(ctx: ActionContext) {
  const found = await ctx.payload.find({ collection: 'profiles', where: { owner: { equals: me(ctx) } }, ...all, limit: 1, req: ctx.req })
  if (!(found.docs[0] as { name?: string | null } | undefined)?.name)
    throw refuse('name-needed', 'Pick a display name first, so your mates know it is you.')
}

async function cleanName(ctx: ActionContext, value: unknown): Promise<string> {
  const { config } = await loadQuiz(ctx.payload)
  const name = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (name.length < 2 || name.length > config.league.nameMaxLength)
    throw refuse('bad-name', `A league name is 2 to ${config.league.nameMaxLength} characters.`)
  if (hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different league name.')
  return name
}

async function setCount(ctx: ActionContext, leagueId: number, members: number, now: number) {
  await ctx.payload.update({ collection: 'leagues', id: leagueId, data: { members, ...(members === 0 ? { closedAt: new Date(now).toISOString() } : {}) } as never, ...all, req: ctx.req })
}

/** The caller's leagues as the Leagues tab lists them. */
export async function leagueSummaries(ctx: ActionContext, now: number): Promise<LeagueSummary[]> {
  const memberships = await myMemberships(ctx)
  const leagues = await leaguesByIds(ctx, memberships.map(leagueOf))
  const day = gameDay(now)
  const self = String(me(ctx))
  const summaries: LeagueSummary[] = []
  for (const league of leagues.filter(l => !l.closedAt).sort((a, b) => compareNames(a.name, b.name))) {
    const members = await membersOf(ctx, league.id)
    const totals = await totalsFor(ctx, members.map(m => m.userId), [day])
    const today = new Map(members.flatMap(m => (totals.get(m.userId)?.get(day) ? [[m.userId, totals.get(m.userId)!.get(day)!] as const] : [])))
    const table = rankDay(members, today)
    summaries.push({
      id: String(league.id),
      name: league.name,
      members: members.length,
      played: table.filter(e => e.rank !== null).length,
      myRank: table.find(e => e.userId === self)?.rank ?? null,
      isAdmin: members.find(m => m.userId === self)?.role === 'admin',
      inviteCode: league.inviteCode,
    })
  }
  return summaries
}

const listBody = async (ctx: ActionContext, now: number): Promise<LeaguesResponse> => ({ now, leagues: await leagueSummaries(ctx, now) })

export const createLeagueAction = defineAction({
  path: '/league/create',
  ...moves,
  handler: async (ctx) => {
    await requireName(ctx)
    const name = await cleanName(ctx, ctx.body.name)
    const now = serverNow(ctx.req)
    const inviteCode = await createInviteCode(ctx.req, { collection: 'leagues', field: 'inviteCode', prefix: slugify(name).slice(0, 24) || 'league' })
    const league = await ctx.payload.create({ collection: 'leagues', data: { name, inviteCode, members: 0, createdBy: me(ctx) } as never, ...all, req: ctx.req }) as unknown as LeagueDoc
    await joinGroup(ctx.req, { scope: LEAGUE_GROUP, groupId: league.id, userId: me(ctx), maxMembers: 1, now, startField: 'since', data: { role: 'admin' } })
    await setCount(ctx, league.id, 1, now)
    return { status: 201, body: { ...(await listBody(ctx, now)), leagueId: String(league.id) } }
  },
})

async function byCode(ctx: ActionContext, code: unknown): Promise<LeagueDoc> {
  const league = await findByInviteCode<LeagueDoc>(ctx.req, { collection: 'leagues', field: 'inviteCode', code, where: { closedAt: { exists: false } } })
  if (!league)
    throw refuse('invite-missing', 'That invite link does not work. Ask for a new one.', 404)
  return league
}

/** `POST /api/league/preview` `{ code }`: what an invite link leads to, before joining. */
export const previewLeagueAction = defineAction({
  path: '/league/preview',
  ...reads,
  handler: async (ctx) => {
    const league = await byCode(ctx, ctx.body.code)
    const { config } = await loadQuiz(ctx.payload)
    const members = await membersOf(ctx, league.id)
    const body: LeaguePreview = { id: String(league.id), name: league.name, members: members.length, full: members.length >= config.league.maxMembers, alreadyIn: members.some(m => m.userId === String(me(ctx))) }
    return { body }
  },
})

export const joinLeagueAction = defineAction({
  path: '/league/join',
  ...moves,
  handler: async (ctx) => {
    await requireName(ctx)
    const league = await byCode(ctx, ctx.body.code)
    const { config } = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const joined = await joinGroup(ctx.req, { scope: LEAGUE_GROUP, groupId: league.id, userId: me(ctx), maxMembers: config.league.maxMembers, now, startField: 'since', data: { role: 'member' } })
    if (joined.joined)
      await setCount(ctx, league.id, joined.members, now)
    return { body: { ...(await listBody(ctx, now)), leagueId: String(league.id) } }
  },
})

/** Leaving hands the admin role to the longest-standing member; the last one out closes the league. */
export const leaveLeagueAction = defineAction({
  path: '/league/leave',
  ...moves,
  handler: async (ctx) => {
    const { league, mine } = await requireLeague(ctx, ctx.body.leagueId)
    const now = serverNow(ctx.req)
    await lockRows(ctx.req, 'leagues', 'id', league.id)
    await leaveGroup(ctx.req, { scope: LEAGUE_GROUP, groupId: league.id, userId: me(ctx), now })
    const rest = await membersOf(ctx, league.id)
    if (mine.role === 'admin' && rest.length > 0 && !rest.some(m => m.role === 'admin'))
      await ctx.payload.update({ collection: 'league-members', id: rest[0]!.id, data: { role: 'admin' } as never, ...all, req: ctx.req })
    await setCount(ctx, league.id, rest.length, now)
    return { body: await listBody(ctx, now) }
  },
})

export const renameLeagueAction = defineAction({
  path: '/league/rename',
  rateLimit: { limit: 20, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const { league, mine } = await requireLeague(ctx, ctx.body.leagueId)
    if (mine.role !== 'admin')
      throw refuse('not-admin', 'Only the league\'s admin can rename it.', 403)
    const name = await cleanName(ctx, ctx.body.name)
    await ctx.payload.update({ collection: 'leagues', id: league.id, data: { name } as never, ...all, req: ctx.req })
    return { body: await listBody(ctx, serverNow(ctx.req)) }
  },
})

export const removeMemberAction = defineAction({
  path: '/league/remove',
  rateLimit: { limit: 30, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const { league, members, mine } = await requireLeague(ctx, ctx.body.leagueId)
    if (mine.role !== 'admin')
      throw refuse('not-admin', 'Only the league\'s admin can remove someone.', 403)
    const target = members.find(m => m.userId === String(ctx.body.userId))
    if (!target || target.userId === mine.userId)
      throw refuse('bad-member', 'Pick someone else in the league.')
    const now = serverNow(ctx.req)
    await lockRows(ctx.req, 'leagues', 'id', league.id)
    await leaveGroup(ctx.req, { scope: LEAGUE_GROUP, groupId: league.id, userId: target.userId, now })
    // Counted after the lock: the list read before it may be out of date.
    await setCount(ctx, league.id, (await membersOf(ctx, league.id)).length, now)
    return { body: await listBody(ctx, now) }
  },
})

export const listLeaguesAction = defineAction({
  path: '/league/list',
  ...reads,
  handler: async ctx => ({ body: await listBody(ctx, serverNow(ctx.req)) }),
})

export const leagueActions = [createLeagueAction, previewLeagueAction, joinLeagueAction, leaveLeagueAction, renameLeagueAction, removeMemberAction, listLeaguesAction]
