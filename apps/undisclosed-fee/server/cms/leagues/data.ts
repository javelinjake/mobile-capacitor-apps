import type { ActionContext } from '@ld/backend'
import type { DayTotals, MemberRef } from '@ld/undisclosed-fee-core'
import type { DayResultDoc } from '../quiz/play-store'
import { findAll } from '@ld/backend'
import { APIError } from 'payload'
import { me, ownerOf, totalsOf } from '../quiz/play-store'

// Reading leagues and the people in them. Server code reads with overrideAccess and decides itself what to answer:
// a member sees their leagues, never anyone else's.

export interface LeagueDoc {
  id: number
  name: string
  inviteCode: string
  members: number
  createdBy: number | { id: number }
  closedAt?: string | null
}

export interface MembershipDoc {
  id: number
  owner: number | { id: number }
  league: number | { id: number }
  role: 'admin' | 'member'
  since: string
  leftAt?: string | null
}

export interface Member extends MemberRef {
  id: number
  role: 'admin' | 'member'
  since: string
}

/**
 * The most rows one read here returns. Each read is one league's members (at most `league.maxMembers`), the profiles
 * of those members, or one player's leagues: all far below this, so the cap only stops a runaway read.
 */
const LEAGUE_READ_CAP = 1000
const all = { depth: 0, pagination: false, limit: LEAGUE_READ_CAP, overrideAccess: true } as const

/** What the readers below use of an action's context. A cron has no caller, and none of them needs one. */
export type LeagueReadContext = Pick<ActionContext, 'payload' | 'req'>
export const leagueOf = (doc: MembershipDoc) => (typeof doc.league === 'object' ? doc.league.id : doc.league)

export function refuse(code: string, message: string, status = 400): APIError {
  return new APIError(message, status, { code }, true)
}

export async function myMemberships(ctx: ActionContext): Promise<MembershipDoc[]> {
  const found = await ctx.payload.find({ collection: 'league-members', where: { and: [{ owner: { equals: me(ctx) } }, { leftAt: { exists: false } }] }, ...all, req: ctx.req })
  return found.docs as unknown as MembershipDoc[]
}

export async function leaguesByIds(ctx: LeagueReadContext, ids: number[]): Promise<LeagueDoc[]> {
  if (ids.length === 0)
    return []
  const found = await ctx.payload.find({ collection: 'leagues', where: { id: { in: ids } }, ...all, req: ctx.req })
  return found.docs as unknown as LeagueDoc[]
}

/** Display names, with a fallback for anyone who has not picked one. */
export async function namesOf(ctx: LeagueReadContext, userIds: number[]): Promise<Map<number, string>> {
  const found = userIds.length === 0
    ? { docs: [] }
    : await ctx.payload.find({ collection: 'profiles', where: { owner: { in: userIds } }, ...all, req: ctx.req })
  const names = new Map<number, string>()
  for (const doc of found.docs as unknown as Array<{ owner: number | { id: number }, name?: string | null }>) {
    if (doc.name)
      names.set(ownerOf(doc), doc.name)
  }
  for (const id of userIds) {
    if (!names.has(id))
      names.set(id, `Player ${String(id).slice(-3).padStart(3, '0')}`)
  }
  return names
}

export async function membersOf(ctx: LeagueReadContext, leagueId: number): Promise<Member[]> {
  const found = await ctx.payload.find({ collection: 'league-members', where: { and: [{ league: { equals: leagueId } }, { leftAt: { exists: false } }] }, ...all, sort: 'since', req: ctx.req })
  const docs = found.docs as unknown as MembershipDoc[]
  const names = await namesOf(ctx, docs.map(ownerOf))
  return docs.map(doc => ({ id: doc.id, userId: String(ownerOf(doc)), name: names.get(ownerOf(doc))!, role: doc.role, since: doc.since }))
}

/** The caller's league, or a refusal that does not say whether it exists. */
export async function requireLeague(ctx: ActionContext, id: unknown): Promise<{ league: LeagueDoc, members: Member[], mine: Member }> {
  const leagueId = Number(id)
  if (!Number.isInteger(leagueId))
    throw refuse('league-missing', 'Send the league.')
  const memberships = await myMemberships(ctx)
  if (!memberships.some(doc => leagueOf(doc) === leagueId))
    throw refuse('league-missing', 'That league is not one of yours.', 404)
  const [league] = await leaguesByIds(ctx, [leagueId])
  if (!league || league.closedAt)
    throw refuse('league-missing', 'That league is not there any more.', 404)
  const members = await membersOf(ctx, leagueId)
  const mine = members.find(member => member.userId === String(me(ctx)))!
  return { league, members, mine }
}

/** Day totals per member per day, for the given days. */
export async function totalsFor(ctx: LeagueReadContext, userIds: string[], days: string[]): Promise<Map<string, Map<string, DayTotals>>> {
  const results = new Map<string, Map<string, DayTotals>>(userIds.map(id => [id, new Map()]))
  if (userIds.length === 0 || days.length === 0)
    return results
  const found = await findAll(ctx.payload, {
    collection: 'day-results',
    where: { and: [{ owner: { in: userIds.map(Number) } }, { day: { in: days } }] },
    depth: 0,
    overrideAccess: true,
    req: ctx.req,
  })
  for (const doc of found as unknown as DayResultDoc[])
    results.get(String(ownerOf(doc)))?.set(doc.day, totalsOf(doc))
  return results
}
