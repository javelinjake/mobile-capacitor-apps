import type { ActionContext } from '@ld/backend'
import type { CrewCard, CrewJoinMode, CrewLock, CrewMemberView, CrewRole, CrewShout, CrewStatus, MyCrew } from '@ld/pixel-pitch-core'
import type { Payload, Where } from 'payload'
import type { Club, Crew, CrewMember } from '../../payload-types'
import type { LoadedGame } from '../game/load'
import { createHmac, randomInt } from 'node:crypto'
import { findAll, lockRows } from '@ld/backend'
import { canInvite, crewAgeFrom, crewStrength, crewsUnlocked, crewUnlockName, joinFrom, lineupForMatch, scoreLineup, successor } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { findClub, readState, toOwnedCard } from '../game/mutate-club'

// What the crew actions read: crews as anyone may see them, a crew's members as its members see them, and the
// caller's own crew status. Every read here is the server's own (`overrideAccess`), so each function answers only the
// parts the caller may have: clubs' names and looks and line-up scores, never their accounts or anything else.

const ACTIVE: Where = { and: [{ status: { equals: 'member' } }, { leftAt: { exists: false } }] }
const REQUESTED: Where = { status: { equals: 'requested' } }

/** A refused crew request, as the app shows it: a 400 with a code. */
export const refuse = (code: string, message: string) => new APIError(message, 400, { code }, true)

const relId = (value: number | { id: number } | null | undefined) => (typeof value === 'object' && value !== null ? value.id : value ?? null)
const time = (value: string | null | undefined) => (value ? Date.parse(value) : null)
/** What a read needs: the Local API and the request it joins. Actions pass their context; the daily job its own. */
export type CrewDb = Pick<ActionContext, 'payload' | 'req'>

/**
 * The server's secret for a crew week, in the seed of every crew game (duels, the Super Computer's games, house crews),
 * so nobody can play a result out on their phone beforehand to pick a line-up. Made from Payload's secret for each
 * week: never stored, never sent.
 */
export const crewSalt = (payload: Payload, week: number) => createHmac('sha256', payload.secret).update(`crew-games:${week}`).digest('base64url').slice(0, 22)

export const isGuest = (ctx: ActionContext) => Boolean((ctx.user as { isAnonymous?: boolean | null }).isAnonymous)

export function toCard(crew: Crew): CrewCard {
  return {
    id: String(crew.id),
    name: crew.name,
    motto: crew.motto ?? '',
    crest: crew.crest,
    kitPrimary: crew.kitPrimary,
    kitSecondary: crew.kitSecondary,
    joinMode: crew.joinMode as CrewJoinMode,
    members: crew.members,
    strength: crew.strength,
    treasury: crew.treasury ?? 0,
  }
}

async function findMembers(ctx: CrewDb, where: Where) {
  return findAll(ctx.payload, { collection: 'crew-members', where, depth: 0, sort: 'since', overrideAccess: true, req: ctx.req })
}

/** Every membership row of one player, accepted, asked or ended. */
export const membershipsOf = (ctx: CrewDb, owner: number | string) => findMembers(ctx, { owner: { equals: owner } })

export const isActive = (row: CrewMember) => row.status === 'member' && !row.leftAt

/** A crew's members now, and its open requests. */
export const membersOf = (ctx: CrewDb, crewId: number) => findMembers(ctx, { and: [{ crew: { equals: crewId } }, ACTIVE] })
export const requestsOf = (ctx: CrewDb, crewId: number) => findMembers(ctx, { and: [{ crew: { equals: crewId } }, REQUESTED] })
/**
 * When a player removed from a crew may join that crew again: from next Monday if it removed them this week, else
 * null. It stops a leader removing a likely loser before kick-off and inviting them straight back; the player may
 * join any other crew at once.
 */
export function rejoinFrom(memberships: readonly CrewMember[], crewId: number, now: number, game: LoadedGame): number | null {
  const removedAt = memberships.filter(row => relId(row.crew as never) === crewId && row.ended === 'removed').map(row => time(row.leftAt) ?? 0).reduce((a, b) => Math.max(a, b), 0)
  return joinFrom(removedAt > 0 ? removedAt : null, now, game.config)
}

/** Everyone who was ever accepted into a crew, past members too: who was there at each kick-off. */
export const everyMember = (ctx: CrewDb, crewId: number) => findMembers(ctx, { and: [{ crew: { equals: crewId } }, { status: { equals: 'member' } }] })

export async function findCrew(ctx: CrewDb, id: number): Promise<Crew | null> {
  if (!Number.isInteger(id) || id <= 0)
    return null
  const found = await ctx.payload.find({ collection: 'crews', where: { id: { equals: id } }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs[0] ?? null
}

export async function crewByCode(ctx: ActionContext, code: unknown): Promise<Crew | null> {
  if (typeof code !== 'string' || !/^[A-Z0-9]{4,12}$/i.test(code.trim()))
    return null
  const found = await ctx.payload.find({ collection: 'crews', where: { and: [{ inviteCode: { equals: code.trim().toUpperCase() } }, { closedAt: { exists: false } }] }, limit: 1, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs[0] ?? null
}

// Six characters with no 0/O or 1/I/L to misread: 30^6 is about 700 million codes.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ2345679'

/** A new invite code no crew has. */
export async function freshInviteCode(ctx: ActionContext): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('')
    const taken = await ctx.payload.count({ collection: 'crews', where: { inviteCode: { equals: code } }, overrideAccess: true, req: ctx.req })
    if (taken.totalDocs === 0)
      return code
  }
  throw new Error('Could not find a free invite code.')
}

interface Scored { club: Club, score: number }

/**
 * Players' line-up scores now, from their clubs and cards, scored exactly as their matches are (chemistry and album
 * included), to one decimal. A player with no club is left out.
 */
export async function lineupScores(ctx: CrewDb, owners: ReadonlyArray<number | string>, game: LoadedGame): Promise<Map<string, Scored>> {
  const scores = new Map<string, Scored>()
  if (owners.length === 0)
    return scores
  const ids = owners.map(Number)
  const [clubs, cards] = await Promise.all([
    ctx.payload.find({ collection: 'clubs', where: { owner: { in: ids } }, pagination: false, limit: ids.length, depth: 0, overrideAccess: true, req: ctx.req }),
    findAll(ctx.payload, { collection: 'cards', where: { owner: { in: ids } }, depth: 0, sort: 'id', overrideAccess: true, req: ctx.req }),
  ])
  for (const club of clubs.docs) {
    const owner = String(relId(club.owner as never))
    const own = cards.filter(card => String(relId(card.owner as never)) === owner).map(toOwnedCard)
    const lineup = lineupForMatch(readState(club, game.config), own, game.players, game.config)
    const exact = scoreLineup(lineup.formation, lineup.players, game.config, lineup.bonus).exact
    scores.set(owner, { club, score: Math.round(exact * 10) / 10 })
  }
  return scores
}

function toView(row: CrewMember, scored: Scored | undefined, self: string): CrewMemberView {
  const owner = String(relId(row.owner as never))
  return {
    id: String(row.id),
    clubName: scored?.club.name ?? 'A club',
    crest: scored?.club.crest ?? 0,
    kitPrimary: scored?.club.kitPrimary ?? '#3f7fd6',
    kitSecondary: scored?.club.kitSecondary ?? '#f4f4f4',
    tier: (scored?.club.tier as number | null | undefined) ?? 1,
    lineupScore: scored?.score ?? row.lineupScore,
    role: row.role as CrewRole,
    since: time(row.since) ?? 0,
    self: owner === self,
  }
}

const ROLE_ORDER: Record<CrewRole, number> = { leader: 0, officer: 1, member: 2 }

/**
 * A crew as its members see it, with everyone's line-up score worked out now. The stored copies (each member's
 * score, the crew's size and strength) are brought up to date while it is at it, so the finder stays right. Any of
 * those writes takes the crew's row first, as every crew write does, so a look never deadlocks with a member leaving.
 */
export async function crewForMember(ctx: ActionContext, crew: Crew, game: LoadedGame, given: CrewRole): Promise<MyCrew> {
  const self = String(ctx.user.id)
  let locked = false
  const lockCrew = async () => {
    if (!locked)
      await lockRows(ctx.req, 'crews', 'id', crew.id)
    locked = true
  }
  const members = await membersOf(ctx, crew.id)
  // A leader who deleted their account took their membership with them: the lead passes on the next look.
  if (members.length > 0 && !members.some(row => row.role === 'leader')) {
    const next = successor(members.map(row => ({ id: String(row.id), role: row.role as CrewRole, since: Date.parse(row.since), row })))
    if (next) {
      await lockCrew()
      await ctx.payload.update({ collection: 'crew-members', id: next.row.id, data: { role: 'leader' }, overrideAccess: true, req: ctx.req })
      next.row.role = 'leader'
    }
  }
  const role = (members.find(row => String(relId(row.owner as never)) === self)?.role as CrewRole | undefined) ?? given
  const requests = canInvite(role) ? await requestsOf(ctx, crew.id) : []
  const scores = await lineupScores(ctx, [...members, ...requests].map(row => relId(row.owner as never) as number), game)

  for (const row of members) {
    const score = scores.get(String(relId(row.owner as never)))?.score
    if (score !== undefined && Math.abs(score - row.lineupScore) >= 0.05) {
      await lockCrew()
      await ctx.payload.update({ collection: 'crew-members', id: row.id, data: { lineupScore: score }, overrideAccess: true, req: ctx.req })
    }
  }
  const strength = crewStrength(members.map(row => scores.get(String(relId(row.owner as never)))?.score ?? row.lineupScore))
  let current = crew
  if (crew.members !== members.length || Math.abs(crew.strength - strength) >= 0.05) {
    await lockCrew()
    current = await ctx.payload.update({ collection: 'crews', id: crew.id, data: { members: members.length, strength }, overrideAccess: true, req: ctx.req })
  }

  const views = members.map(row => toView(row, scores.get(String(relId(row.owner as never))), self))
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || b.lineupScore - a.lineupScore || a.since - b.since)
  const mine = members.find(row => String(relId(row.owner as never)) === self)
  return {
    crew: { ...toCard(current), inviteCode: canInvite(role) ? current.inviteCode : null },
    members: views,
    requests: requests.map(row => toView(row, scores.get(String(relId(row.owner as never))), self)),
    role,
    wall: await wallOf(ctx, crew.id, mine ? mine.id : null, game),
  }
}

/** The crew's wall, newest first, as the set messages' words now. A message the config no longer has is left out. */
async function wallOf(ctx: CrewDb, crewId: number, self: number | null, game: LoadedGame): Promise<CrewShout[]> {
  const texts = new Map(game.config.crews.shouts.map(entry => [entry.id, entry.text]))
  const found = await ctx.payload.find({ collection: 'crew-shouts', where: { crew: { equals: crewId } }, sort: '-at', limit: game.config.crews.wallSize, depth: 0, overrideAccess: true, req: ctx.req })
  return found.docs.filter(doc => texts.has(doc.shout)).map(doc => ({ id: String(doc.id), shout: doc.shout, text: texts.get(doc.shout)!, clubName: doc.clubName, at: Date.parse(doc.at), self: doc.member === self }))
}

const LOCK: Record<Exclude<CrewLock, 'league'>, string> = {
  'guest': 'Crews need an account, so your place survives a new phone. Sign up in Settings.',
  'no-club': 'Found your club first.',
}

/** Why crews are closed to this player, or null when they are open. */
export function lockOf(ctx: ActionContext, club: Club | undefined, game: LoadedGame): CrewLock | null {
  if (isGuest(ctx))
    return 'guest'
  if (!club)
    return 'no-club'
  return crewsUnlocked(readState(club, game.config).league.tier, game.config) ? null : 'league'
}

export function requireOpen(lock: CrewLock | null, game: LoadedGame) {
  if (lock)
    throw refuse(`crew-${lock}`, lock === 'league' ? `Crews open at ${crewUnlockName(game.config)}.` : LOCK[lock])
}

export interface CrewSelf {
  club: Club | undefined
  lock: CrewLock | null
  memberships: CrewMember[]
  active: CrewMember | null
  /** When they may join a crew again after leaving one this week, or null. */
  joinFrom: number | null
  /** When their club is old enough to join a crew, or null when it is. */
  ageFrom: number | null
}

/** The caller's club, whether crews are open to them, and their memberships. */
export async function crewSelf(ctx: ActionContext, game: LoadedGame, now: number): Promise<CrewSelf> {
  const club = await findClub(ctx)
  const memberships = await membershipsOf(ctx, ctx.user.id)
  const lastLeft = memberships.filter(row => row.ended === 'left').map(row => time(row.leftAt) ?? 0).reduce((a, b) => Math.max(a, b), 0)
  return {
    club,
    lock: lockOf(ctx, club, game),
    memberships,
    active: memberships.find(isActive) ?? null,
    joinFrom: joinFrom(lastLeft > 0 ? lastLeft : null, now, game.config),
    ageFrom: crewAgeFrom(club?.foundedAt ? Date.parse(club.foundedAt) : null, now, game.config),
  }
}

/** Everything the crew screen shows, for the caller. */
export async function crewStatus(ctx: ActionContext, game: LoadedGame, now: number): Promise<CrewStatus> {
  const self = await crewSelf(ctx, game, now)
  const crewId = self.active ? relId(self.active.crew as never) : null
  const crew = crewId ? await findCrew(ctx, crewId) : null
  const asked = await Promise.all(self.memberships.filter(row => row.status === 'requested').map(row => findCrew(ctx, relId(row.crew as never) as number)))
  return {
    locked: self.lock,
    unlockTier: game.config.crews.unlockTier,
    crew: crew && self.active ? await crewForMember(ctx, crew, game, self.active.role as CrewRole) : null,
    asked: asked.filter((entry): entry is Crew => Boolean(entry) && !entry!.closedAt).map(toCard),
    joinFrom: self.joinFrom,
    ageFrom: self.ageFrom,
  }
}

export { relId }
