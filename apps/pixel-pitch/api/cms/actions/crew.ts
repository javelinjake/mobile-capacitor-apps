import type { ActionContext } from '@ld/backend'
import type { CrewAnswer, CrewJoinMode, CrewRole } from '@ld/pixel-pitch-core'
import type { Crew, CrewMember } from '../../payload-types'
import type { CrewSelf } from '../crew/crew-data'
import type { LoadedGame } from '../game/load'
import { assertBulk, defineAction, findAll, lockRows, serverNow } from '@ld/backend'
import { canInvite, canManage, CREST_COUNT, crewMotto, crewName, crewNameKey, isJoinMode, joinFrom, pickCrewFor, rankCrews, successor } from '@ld/pixel-pitch-core'
import { crewByCode, crewSelf, crewStatus, findCrew, freshInviteCode, lineupScores, membershipsOf, membersOf, refuse, rejoinFrom, relId, requestsOf, requireOpen, toCard } from '../crew/crew-data'
import { notifyPlayers } from '../crew/notify'
import { loadGame } from '../game/load'
import { lockClub, rule } from '../game/mutate-club'

// Crews: make one, find one, join, ask to join, answer, leave, remove, promote, edit. Every write locks the caller's
// club row first (so one player's crew actions run one at a time), and joins lock the crew's row too (so two joins at
// once cannot pass the cap). Accepting a request locks the asker's club as well, so they cannot join somewhere else
// at the same moment; `activeOwner` (unique) is the database's own guard on one crew each. Each answers the caller's
// whole crew status, so the app updates in one round trip.

const writes = { rateLimit: { limit: 30, windowMs: 60_000 } }
// Joining, asking and leaving: a handful an hour is plenty, and stops one account churning through crews.
const moves = { rateLimit: { limit: 12, windowMs: 3_600_000 } }
const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const iso = (at: number) => new Date(at).toISOString()
const HEX = /^#[0-9a-f]{6}$/i

interface Begun { game: LoadedGame, now: number, self: CrewSelf }

async function begin(ctx: ActionContext): Promise<Begun> {
  await lockClub(ctx)
  const game = await loadGame(ctx.payload)
  const now = serverNow(ctx.req)
  return { game, now, self: await crewSelf(ctx, game, now) }
}

const answer = async (ctx: ActionContext, { game, now }: Begun) => ({ body: await crewStatus(ctx, game, now) })

/** Crews must be open to the caller, and they must be free to join one: in none, and not changed crew this week. */
function requireFree({ self, game }: Begun) {
  requireOpen(self.lock, game)
  if (self.active)
    throw refuse('crew-member', 'You are in a crew already. Leave it first.')
  if (self.joinFrom !== null)
    throw refuse('crew-cooldown', 'You changed crew this week. You can join another from Monday.')
  if (self.ageFrom !== null)
    throw refuse('crew-too-new', 'Crews open a day after your club is founded. Play a few matches first.')
}

function requireMember({ self }: Begun): CrewMember {
  if (!self.active)
    throw refuse('crew-none', 'You are not in a crew.')
  return self.active
}

async function requireCrew(ctx: ActionContext, id: unknown): Promise<Crew> {
  const crew = await findCrew(ctx, Number(id))
  if (!crew || crew.closedAt)
    throw refuse('crew-missing', 'That crew is not there any more.')
  return crew
}

/** A row of the caller's crew, by membership id: a member, or a request. */
async function rowOf(ctx: ActionContext, crewId: number, id: unknown, kind: 'member' | 'requested'): Promise<CrewMember> {
  const rows = kind === 'member' ? await membersOf(ctx, crewId) : await requestsOf(ctx, crewId)
  const row = rows.find(entry => String(entry.id) === String(id))
  if (!row)
    throw refuse('crew-row', kind === 'member' ? 'They are not in your crew.' : 'That request is not there any more.')
  return row
}

const ownerOf = (row: CrewMember) => relId(row.owner as never) as number
const clubName = (begun: Begun) => begun.self.club?.name ?? 'A player'

/** The crew's leader and officers, who answer requests. */
async function managersOf(ctx: ActionContext, crewId: number) {
  return (await membersOf(ctx, crewId)).filter(row => canInvite(row.role as CrewRole)).map(ownerOf)
}

/** Requests the player has made, anywhere: joining a crew withdraws them all. */
async function dropRequests(ctx: ActionContext, owner: number) {
  assertBulk(await ctx.payload.delete({ collection: 'crew-members', where: { and: [{ owner: { equals: owner } }, { status: { equals: 'requested' } }] }, overrideAccess: true, req: ctx.req }), 'Withdrawing the manager\'s other requests')
}

/**
 * Puts a player in a crew, checking there is room with the crew's row locked. The caller joins with a new row of
 * their own; someone else (an accepted request) joins by their own request row turning into a membership, because a
 * row is always owned by the player it is about and the owner hook gives a new row to whoever is asking.
 */
async function addMember(ctx: ActionContext, crew: Crew, owner: number, role: CrewRole, { game, now }: Begun, request?: CrewMember) {
  await lockRows(ctx.req, 'crews', 'id', crew.id)
  if (rejoinFrom(await membershipsOf(ctx, owner), crew.id, now, game) !== null)
    throw refuse('crew-removed', 'That crew removed you this week. You can join it again from Monday, or join another crew now.')
  const members = await membersOf(ctx, crew.id)
  if (members.length >= game.config.crews.maxMembers)
    throw refuse('crew-full', 'That crew is full.')
  const score = (await lineupScores(ctx, [owner], game)).get(String(owner))?.score ?? 0
  const joined = { crew: crew.id, status: 'member' as const, role, since: iso(now), lineupScore: score, activeOwner: owner }
  if (request) {
    await ctx.payload.update({ collection: 'crew-members', id: request.id, data: joined, overrideAccess: true, req: ctx.req })
    assertBulk(await ctx.payload.delete({ collection: 'crew-members', where: { and: [{ owner: { equals: owner } }, { status: { equals: 'requested' } }, { id: { not_equals: request.id } }] }, overrideAccess: true, req: ctx.req }), 'Withdrawing the manager\'s other requests')
  }
  else {
    if (owner !== Number(ctx.user.id))
      throw new Error('A new membership row can only be the caller\'s own.')
    await dropRequests(ctx, owner)
    await ctx.payload.create({ collection: 'crew-members', data: { owner, ...joined }, overrideAccess: true, req: ctx.req })
  }
  await ctx.payload.update({ collection: 'crews', id: crew.id, data: { members: members.length + 1 }, overrideAccess: true, req: ctx.req })
}

/** A name no open crew has. Throws when taken, unless `suffix`, which tries "Name 2", "Name 3" and so on. */
async function freeName(ctx: ActionContext, name: string, game: LoadedGame, suffix = false): Promise<string> {
  for (let n = 1; n < 50; n++) {
    const base = n === 1 ? name : `${name.slice(0, game.config.crews.nameMax - String(n).length - 1).trim()} ${n}`
    const taken = await ctx.payload.count({ collection: 'crews', where: { nameKey: { equals: crewNameKey(base) } }, overrideAccess: true, req: ctx.req })
    if (taken.totalDocs === 0)
      return base
    if (!suffix)
      throw refuse('crew-name-taken', 'Another crew has that name.')
  }
  throw refuse('crew-name-taken', 'Another crew has that name.')
}

async function makeCrew(ctx: ActionContext, begun: Begun, input: { name: string, motto: string, joinMode: CrewJoinMode, crest: number, kitPrimary: string, kitSecondary: string }) {
  const crew = await ctx.payload.create({
    collection: 'crews',
    data: { ...input, nameKey: crewNameKey(input.name), inviteCode: await freshInviteCode(ctx), members: 0, strength: 0, superMark: 1, treasury: 0 },
    overrideAccess: true,
    req: ctx.req,
  })
  await addMember(ctx, crew, Number(ctx.user.id), 'leader', begun)
  return crew
}

export const crewStatusAction = defineAction({
  path: '/crew/status',
  ...reads,
  handler: async ctx => ({ body: await crewStatus(ctx, await loadGame(ctx.payload), serverNow(ctx.req)) }),
})

export const createCrewAction = defineAction({
  path: '/crew/create',
  ...moves,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    requireFree(begun)
    const { config } = begun.game
    const club = begun.self.club!
    const name = await freeName(ctx, rule(() => crewName(ctx.body.name, config)), begun.game)
    const crest = Number(ctx.body.crest)
    await makeCrew(ctx, begun, {
      name,
      motto: rule(() => crewMotto(ctx.body.motto, config)),
      joinMode: isJoinMode(ctx.body.joinMode) ? ctx.body.joinMode : 'open',
      crest: Number.isInteger(crest) && crest >= 0 && crest < CREST_COUNT ? crest : club.crest,
      kitPrimary: typeof ctx.body.kitPrimary === 'string' && HEX.test(ctx.body.kitPrimary) ? ctx.body.kitPrimary : club.kitPrimary,
      kitSecondary: typeof ctx.body.kitSecondary === 'string' && HEX.test(ctx.body.kitSecondary) ? ctx.body.kitSecondary : club.kitSecondary,
    })
    return answer(ctx, begun)
  },
})

export const findCrewsAction = defineAction({
  path: '/crew/find',
  ...reads,
  handler: async (ctx) => {
    const game = await loadGame(ctx.payload)
    const self = await crewSelf(ctx, game, serverNow(ctx.req))
    requireOpen(self.lock, game)
    const key = typeof ctx.body.query === 'string' ? crewNameKey(ctx.body.query) : ''
    const found = await ctx.payload.find({
      collection: 'crews',
      where: { and: [{ closedAt: { exists: false } }, { joinMode: { not_equals: 'invite' } }, { members: { greater_than: 0 } }, { members: { less_than: game.config.crews.maxMembers } }, ...(key ? [{ nameKey: { like: key } }] : [])] },
      limit: 200,
      depth: 0,
      overrideAccess: true,
      req: ctx.req,
    })
    const score = (await lineupScores(ctx, [ctx.user.id], game)).get(String(ctx.user.id))?.score ?? 0
    return { body: { crews: rankCrews(found.docs.map(toCard), score, game.config).slice(0, 30), score } }
  },
})

/** The crew an invite code opens, for the invite link's page: anyone signed in may look, even before League 2. */
export const previewCrewAction = defineAction({
  path: '/crew/preview',
  ...reads,
  handler: async (ctx) => {
    const crew = await crewByCode(ctx, ctx.body.code)
    if (!crew)
      throw refuse('crew-code', 'That invite code does not open a crew.')
    return { body: { crew: toCard(crew) } }
  },
})

export const joinCrewAction = defineAction({
  path: '/crew/join',
  ...moves,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    requireFree(begun)
    const byCode = ctx.body.code !== undefined
    const crew = byCode ? await crewByCode(ctx, ctx.body.code) : await requireCrew(ctx, ctx.body.crewId)
    if (!crew)
      throw refuse('crew-code', 'That invite code does not open a crew.')
    // An invite code opens any crew; without one, only an open crew can be joined straight away.
    if (!byCode && crew.joinMode !== 'open')
      throw refuse('crew-closed', crew.joinMode === 'request' ? 'This crew takes requests: ask to join.' : 'This crew is invite only.')
    await addMember(ctx, crew, Number(ctx.user.id), 'member', begun)
    const leader = (await membersOf(ctx, crew.id)).filter(row => row.role === 'leader').map(ownerOf)
    notifyPlayers(ctx, leader, { title: `${clubName(begun)} joined ${crew.name}`, body: `Your crew has ${crew.members + 1} members now.` })
    return answer(ctx, begun)
  },
})

export const findMeACrewAction = defineAction({
  path: '/crew/find-me',
  ...moves,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    requireFree(begun)
    const { config } = begun.game
    const open = await ctx.payload.find({
      collection: 'crews',
      where: { and: [{ closedAt: { exists: false } }, { joinMode: { equals: 'open' } }, { members: { greater_than: 0 } }, { members: { less_than: config.crews.maxMembers } }] },
      limit: 200,
      depth: 0,
      overrideAccess: true,
      req: ctx.req,
    })
    const score = (await lineupScores(ctx, [ctx.user.id], begun.game)).get(String(ctx.user.id))?.score ?? 0
    // Never a crew that removed them this week.
    const allowed = open.docs.filter(doc => rejoinFrom(begun.self.memberships, doc.id, begun.now, begun.game) === null)
    const pick = pickCrewFor(allowed.map(doc => ({ ...toCard(doc), doc })), score, config)
    if (pick) {
      await addMember(ctx, pick.doc, Number(ctx.user.id), 'member', begun)
      const leader = (await membersOf(ctx, pick.doc.id)).filter(row => row.role === 'leader').map(ownerOf)
      notifyPlayers(ctx, leader, { title: `${clubName(begun)} joined ${pick.doc.name}`, body: `Your crew has ${pick.doc.members + 1} members now.` })
      return answer(ctx, begun)
    }
    // No open crew has room: a new open one, named after the club, for the next players to find.
    const club = begun.self.club!
    const name = await freeName(ctx, rule(() => crewName(`${club.name.slice(0, config.crews.nameMax - 5).trim()} Crew`, config)), begun.game, true)
    await makeCrew(ctx, begun, { name, motto: '', joinMode: 'open', crest: club.crest, kitPrimary: club.kitPrimary, kitSecondary: club.kitSecondary })
    return answer(ctx, begun)
  },
})

export const askCrewAction = defineAction({
  path: '/crew/ask',
  ...moves,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    requireFree(begun)
    const crew = await requireCrew(ctx, ctx.body.crewId)
    if (crew.joinMode !== 'request')
      throw refuse('crew-closed', crew.joinMode === 'open' ? 'This crew is open: join it straight away.' : 'This crew is invite only.')
    if (crew.members >= begun.game.config.crews.maxMembers)
      throw refuse('crew-full', 'That crew is full.')
    if (rejoinFrom(begun.self.memberships, crew.id, begun.now, begun.game) !== null)
      throw refuse('crew-removed', 'That crew removed you this week. You can ask again from Monday, or join another crew now.')
    if (begun.self.memberships.some(row => row.status === 'requested' && relId(row.crew as never) === crew.id))
      return answer(ctx, begun)
    // A crew keeps its newest requests: the oldest make way.
    const waiting = await requestsOf(ctx, crew.id)
    for (const old of waiting.slice(0, Math.max(0, waiting.length - begun.game.config.crews.maxRequests + 1)))
      await ctx.payload.delete({ collection: 'crew-members', id: old.id, overrideAccess: true, req: ctx.req })
    await ctx.payload.create({ collection: 'crew-members', data: { owner: Number(ctx.user.id), crew: crew.id, status: 'requested', role: 'member', since: iso(begun.now), lineupScore: 0 }, overrideAccess: true, req: ctx.req })
    notifyPlayers(ctx, await managersOf(ctx, crew.id), { title: `${clubName(begun)} asks to join ${crew.name}`, body: 'Say yes or no on the crew page.' })
    return answer(ctx, begun)
  },
})

export const withdrawAskAction = defineAction({
  path: '/crew/withdraw',
  ...writes,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    assertBulk(await ctx.payload.delete({ collection: 'crew-members', where: { and: [{ owner: { equals: ctx.user.id } }, { status: { equals: 'requested' } }, { crew: { equals: Number(ctx.body.crewId) } }] }, overrideAccess: true, req: ctx.req }), 'Withdrawing the request')
    return answer(ctx, begun)
  },
})

export const answerAskAction = defineAction({
  path: '/crew/answer',
  ...writes,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const me = requireMember(begun)
    if (!canInvite(me.role as CrewRole))
      throw refuse('crew-role', 'Only the leader and officers answer requests.')
    const crewId = relId(me.crew as never) as number
    const request = await rowOf(ctx, crewId, ctx.body.memberId, 'requested')
    if (ctx.body.accept !== true) {
      await ctx.payload.delete({ collection: 'crew-members', id: request.id, overrideAccess: true, req: ctx.req })
      return answer(ctx, begun)
    }
    // They may have joined somewhere else, or changed crew this week, since they asked. Their club is locked first, so
    // they cannot join another crew while this one lets them in.
    await lockRows(ctx.req, 'clubs', 'owner_id', ownerOf(request))
    const theirs = await findAll(ctx.payload, { collection: 'crew-members', where: { owner: { equals: ownerOf(request) } }, depth: 0, overrideAccess: true, req: ctx.req })
    const busy = theirs.some(row => row.status === 'member' && !row.leftAt)
    const lastLeft = theirs.filter(row => row.ended === 'left' && row.leftAt).map(row => Date.parse(row.leftAt!)).reduce((a, b) => Math.max(a, b), 0)
    // They cannot join now: the request goes, and the answer says why. It is an answer, not an error, so the delete is
    // kept (a refusal would roll back the action's transaction, and the request would wait there for ever).
    const taken = busy
      ? 'They have joined another crew since they asked.'
      : joinFrom(lastLeft > 0 ? lastLeft : null, begun.now, begun.game.config) !== null
        ? 'They changed crew this week, so they can join from Monday.'
        : rejoinFrom(theirs, crewId, begun.now, begun.game) !== null
          ? 'Your crew removed them this week, so they can join again from Monday.'
          : null
    if (taken) {
      await ctx.payload.delete({ collection: 'crew-members', id: request.id, overrideAccess: true, req: ctx.req })
      const body: CrewAnswer = { ...await crewStatus(ctx, begun.game, begun.now), refused: { code: 'crew-taken', message: taken } }
      return { body }
    }
    const crew = await requireCrew(ctx, crewId)
    await addMember(ctx, crew, ownerOf(request), 'member', begun, request)
    notifyPlayers(ctx, [ownerOf(request)], { title: `You're in ${crew.name}`, body: `${clubName(begun)} said yes. Your crew takes on the Super Computer on Saturday.` })
    return answer(ctx, begun)
  },
})

/**
 * Ends a membership. A leader who goes hands the crew on; the last one out closes it and frees its name. Answers who
 * leads now, when the lead passed.
 */
async function endMembership(ctx: ActionContext, row: CrewMember, ended: 'left' | 'removed', { now }: Begun): Promise<number | null> {
  const crewId = relId(row.crew as never) as number
  await lockRows(ctx.req, 'crews', 'id', crewId)
  await ctx.payload.update({ collection: 'crew-members', id: row.id, data: { leftAt: iso(now), ended, activeOwner: null }, overrideAccess: true, req: ctx.req })
  const rest = (await membersOf(ctx, crewId)).filter(entry => entry.id !== row.id)
  if (rest.length === 0) {
    assertBulk(await ctx.payload.delete({ collection: 'crew-members', where: { and: [{ crew: { equals: crewId } }, { status: { equals: 'requested' } }] }, overrideAccess: true, req: ctx.req }), 'Turning down the crew\'s requests')
    await ctx.payload.update({ collection: 'crews', id: crewId, data: { members: 0, strength: 0, closedAt: iso(now), nameKey: `closed:${crewId}` }, overrideAccess: true, req: ctx.req })
    return null
  }
  let heir: number | null = null
  if (row.role === 'leader') {
    const next = successor(rest.map(entry => ({ id: String(entry.id), role: entry.role as CrewRole, since: Date.parse(entry.since), row: entry })))
    if (next) {
      await ctx.payload.update({ collection: 'crew-members', id: next.row.id, data: { role: 'leader' }, overrideAccess: true, req: ctx.req })
      heir = ownerOf(next.row)
    }
  }
  await ctx.payload.update({ collection: 'crews', id: crewId, data: { members: rest.length }, overrideAccess: true, req: ctx.req })
  return heir
}

export const leaveCrewAction = defineAction({
  path: '/crew/leave',
  ...moves,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const me = requireMember(begun)
    const crew = await findCrew(ctx, relId(me.crew as never) as number)
    const heir = await endMembership(ctx, me, 'left', begun)
    if (heir && crew)
      notifyPlayers(ctx, [heir], { title: `You lead ${crew.name} now`, body: `${clubName(begun)} left the crew and the lead passed to you.` })
    return answer(ctx, begun)
  },
})

export const removeMemberAction = defineAction({
  path: '/crew/remove',
  ...writes,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const me = requireMember(begun)
    const target = await rowOf(ctx, relId(me.crew as never) as number, ctx.body.memberId, 'member')
    if (!canManage(me.role as CrewRole, target.role as CrewRole))
      throw refuse('crew-role', me.role === 'officer' ? 'Officers can remove members, not officers or the leader.' : 'Only the leader and officers remove members.')
    await endMembership(ctx, target, 'removed', begun)
    const crew = await findCrew(ctx, relId(me.crew as never) as number)
    notifyPlayers(ctx, [ownerOf(target)], { title: `You're no longer in ${crew?.name ?? 'your crew'}`, body: 'You can join another crew straight away, or this one again from Monday.' })
    return answer(ctx, begun)
  },
})

export const promoteMemberAction = defineAction({
  path: '/crew/promote',
  ...writes,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const me = requireMember(begun)
    if (me.role !== 'leader')
      throw refuse('crew-role', 'Only the leader changes roles.')
    const role = ctx.body.role
    if (role !== 'leader' && role !== 'officer' && role !== 'member')
      throw refuse('crew-role', 'Choose leader, officer or member.')
    const crewId = relId(me.crew as never) as number
    const target = await rowOf(ctx, crewId, ctx.body.memberId, 'member')
    if (target.id === me.id)
      throw refuse('crew-role', 'Hand the lead to someone else instead.')
    const officers = (await membersOf(ctx, crewId)).filter(entry => entry.role === 'officer' && entry.id !== target.id)
    if (role === 'officer' && officers.length >= begun.game.config.crews.maxOfficers)
      throw refuse('crew-officers', `A crew has ${begun.game.config.crews.maxOfficers} officers at most.`)
    await ctx.payload.update({ collection: 'crew-members', id: target.id, data: { role }, overrideAccess: true, req: ctx.req })
    // Handing on the lead: the old leader becomes an officer if there is room, else a member.
    if (role === 'leader')
      await ctx.payload.update({ collection: 'crew-members', id: me.id, data: { role: officers.length < begun.game.config.crews.maxOfficers ? 'officer' : 'member' }, overrideAccess: true, req: ctx.req })
    const crew = await findCrew(ctx, crewId)
    if (crew && role === 'leader')
      notifyPlayers(ctx, [ownerOf(target)], { title: `You lead ${crew.name} now`, body: `${clubName(begun)} handed you the lead.` })
    else if (crew && role === 'officer' && target.role !== 'officer')
      notifyPlayers(ctx, [ownerOf(target)], { title: `You're an officer of ${crew.name}`, body: 'You can answer requests to join and share the invite code.' })
    return answer(ctx, begun)
  },
})

export const editCrewAction = defineAction({
  path: '/crew/edit',
  ...writes,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const me = requireMember(begun)
    if (me.role !== 'leader')
      throw refuse('crew-role', 'Only the leader edits the crew.')
    const { config } = begun.game
    const crew = await requireCrew(ctx, relId(me.crew as never))
    const data: Partial<Crew> = {}
    if (ctx.body.name !== undefined) {
      const name = rule(() => crewName(ctx.body.name, config))
      if (crewNameKey(name) !== crew.nameKey)
        data.name = await freeName(ctx, name, begun.game)
      else
        data.name = name
      data.nameKey = crewNameKey(data.name)
    }
    if (ctx.body.motto !== undefined)
      data.motto = rule(() => crewMotto(ctx.body.motto, config))
    if (isJoinMode(ctx.body.joinMode))
      data.joinMode = ctx.body.joinMode
    const crest = Number(ctx.body.crest)
    if (ctx.body.crest !== undefined && Number.isInteger(crest) && crest >= 0 && crest < CREST_COUNT)
      data.crest = crest
    if (typeof ctx.body.kitPrimary === 'string' && HEX.test(ctx.body.kitPrimary))
      data.kitPrimary = ctx.body.kitPrimary
    if (typeof ctx.body.kitSecondary === 'string' && HEX.test(ctx.body.kitSecondary))
      data.kitSecondary = ctx.body.kitSecondary
    if (ctx.body.newCode === true)
      data.inviteCode = await freshInviteCode(ctx)
    await ctx.payload.update({ collection: 'crews', id: crew.id, data, overrideAccess: true, req: ctx.req })
    return answer(ctx, begun)
  },
})

export const crewActions = [crewStatusAction, createCrewAction, findCrewsAction, previewCrewAction, joinCrewAction, findMeACrewAction, askCrewAction, withdrawAskAction, answerAskAction, leaveCrewAction, removeMemberAction, promoteMemberAction, editCrewAction]
