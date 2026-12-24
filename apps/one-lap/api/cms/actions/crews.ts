import type { ActionContext } from '@ld/backend'
import type { CrewPreview, CrewResponse, WeekResponse } from '@ld/one-lap-core'
import type { CrewDoc } from '../crews/crews'
import { activeMemberships, createInviteCode, defineAction, findByInviteCode, joinGroup, leaveGroup, lockRows, memberOf, serverNow } from '@ld/backend'
import { CREW_NAME_LENGTH, daysOfWeek, MOST_IN_A_CREW, raceDay, weekOf, winnersOf } from '@ld/one-lap-core'
import { addDays } from '@ld/utils/date/local-time'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { CREW_GROUP } from '../collections/crews'
import { crewsOf, crewWeek, requireCrew, sentCrews } from '../crews/crews'
import { closeIfEmpty } from '../crews/leaving'
import { driversOf, requireName } from '../race/racers'
import { asking, me, refuse, server } from '../race/shared'

const moving = { rateLimit: { limit: 30, windowMs: 3_600_000 } }
/** As many as you like, within reason: every one is read each time the app opens. */
const MOST_CREWS = 30

function crewName(value: unknown): string {
  const name = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (name.length < CREW_NAME_LENGTH.least || name.length > CREW_NAME_LENGTH.most)
    throw refuse('bad-name', `A group’s name is ${CREW_NAME_LENGTH.least} to ${CREW_NAME_LENGTH.most} letters.`)
  if (hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different name for the group.')
  return name
}

/** The first word of the name, to make a code you can read out: `hairpin-K7MQ2P`. */
const codeStart = (name: string) => name.normalize('NFKD').replace(/[^a-z ]/gi, '').trim().split(' ')[0]!.slice(0, 8) || 'lap'

async function join(ctx: ActionContext, crewId: number, now: number) {
  if ((await crewsOf(ctx, me(ctx))).length >= MOST_CREWS)
    throw refuse('too-many-crews', `You can be in ${MOST_CREWS} groups. Leave one first.`)
  await joinGroup(ctx.req, { scope: CREW_GROUP, groupId: crewId, userId: me(ctx), maxMembers: MOST_IN_A_CREW, now, startField: 'since' })
}

async function answer(ctx: ActionContext, crewId: number, now: number): Promise<{ body: CrewResponse }> {
  return { body: { now, crewId: String(crewId), crews: await sentCrews(ctx, await crewsOf(ctx, me(ctx)), raceDay(now)) } }
}

/** `POST /api/crew/create` `{ name, myName? }`: starts a group with you in it. */
export const createCrewAction = defineAction({
  path: '/crew/create',
  ...moving,
  handler: async (ctx) => {
    await requireName(ctx, ctx.body.myName)
    const name = crewName(ctx.body.name)
    const now = serverNow(ctx.req)
    const code = await createInviteCode(ctx.req, { collection: 'crews', field: 'code', prefix: codeStart(name) })
    const crew = await ctx.payload.create({ collection: 'crews', data: { name, code }, ...server, req: ctx.req })
    await join(ctx, crew.id, now)
    return { status: 201, ...await answer(ctx, crew.id, now) }
  },
})

async function byCode(ctx: ActionContext): Promise<CrewDoc> {
  const crew = await findByInviteCode<CrewDoc>(ctx.req, { collection: 'crews', field: 'code', code: ctx.body.code, where: { closedAt: { exists: false } } })
  if (!crew)
    throw refuse('invite-missing', 'That code doesn’t open a group. Check it, or ask for a new link.', 404)
  return crew
}

/** `POST /api/crew/preview` `{ code }`: what a link opens, before you join. Says how many, not who. */
export const previewCrewAction = defineAction({
  path: '/crew/preview',
  idempotent: false,
  rateLimit: { limit: 60, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const crew = await byCode(ctx)
    const members = (await activeMemberships(ctx.req, CREW_GROUP, crew.id)).map(row => Number(memberOf(row)))
    const body: CrewPreview = { now: serverNow(ctx.req), name: crew.name, members: members.length, isFull: members.length >= MOST_IN_A_CREW, isIn: members.includes(me(ctx)) }
    return { body }
  },
})

/** `POST /api/crew/join` `{ code, myName? }` */
export const joinCrewAction = defineAction({
  path: '/crew/join',
  ...moving,
  handler: async (ctx) => {
    await requireName(ctx, ctx.body.myName)
    const crew = await byCode(ctx)
    const now = serverNow(ctx.req)
    await join(ctx, crew.id, now)
    return answer(ctx, crew.id, now)
  },
})

/** `POST /api/crew/leave` `{ crewId }`: takes your times out of its tables. The last one out closes it. */
export const leaveCrewAction = defineAction({
  path: '/crew/leave',
  ...moving,
  handler: async (ctx) => {
    const crew = await requireCrew(ctx, ctx.body.crewId)
    const now = serverNow(ctx.req)
    await lockRows(ctx.req, 'crews', 'id', crew.id)
    await leaveGroup(ctx.req, { scope: CREW_GROUP, groupId: crew.id, userId: me(ctx), now })
    await closeIfEmpty(ctx, crew.id, now)
    return answer(ctx, crew.id, now)
  },
})

/** `POST /api/crew/week` `{ crewId, pace? }`: points by day since Monday, not counting today until it closes, and who won last week. */
export const weekAction = defineAction({
  path: '/crew/week',
  ...asking,
  handler: async (ctx) => {
    const crew = await requireCrew(ctx, ctx.body.crewId)
    const now = serverNow(ctx.req)
    const today = raceDay(now)
    const week = weekOf(today)
    const pace = ctx.body.pace === 'slower' ? 'slower' : 'normal'
    const before = await crewWeek(ctx, crew, addDays(week, -7), pace, today)
    const winners = winnersOf(before)
    const body: WeekResponse = {
      now,
      crewId: String(crew.id),
      week,
      days: daysOfWeek(week),
      today,
      pace,
      drivers: await driversOf(ctx, crew.members.map(member => Number(member.userId))),
      rows: await crewWeek(ctx, crew, week, pace, today),
      last: winners.length === 0 ? null : { winners, by: before[0]!.total - (before.find(row => row.place > 1)?.total ?? 0) },
    }
    return { body }
  },
})
