import type { ActionContext, OwnerLeavingHook } from '@ld/backend'
import type { SentGo } from '@ld/thatll-do-core'
import { createInviteCode, defineAction, findByInviteCode, joinGroup, leaveGroup, lockName, serverNow, toPayloadId } from '@ld/backend'
import { isPossible, TABLE_PLACES, tidyName } from '@ld/thatll-do-core'
import { isDayKey } from '@ld/utils/date/local-time'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { APIError } from 'payload'
import { TABLE_GROUP } from '../collections/trial'
import { canStillSend, closeIfEmpty, me, myPlace, tableBody, weekAt } from '../trial/store'

// The weekly trial, against mates: start a table, join one with its code, leave it, send a go, and read it. The phone
// makes the field by itself from the week's date, so the server only ever hears a time and how many were lost.

const moves = { rateLimit: { limit: 20, windowMs: 3_600_000 } }
const all = { depth: 0, overrideAccess: true } as const

/** An error the app can tell apart by its code, and show as it is. */
function refuse(code: string, message: string, status = 400) {
  return new APIError(message, status, { code }, true)
}

function nameFrom({ body }: ActionContext): string {
  const name = tidyName(body.name)
  if (!name || hasBlockedWord(name))
    throw refuse('bad-name', 'Use a first name, just letters.')
  return name
}

/** One table each: joining another gives up the place on the last. */
async function leaveMine(ctx: ActionContext, now: number) {
  // Two requests from one person wait for each other, or they could end up on two tables.
  await lockName(ctx.req, `trial-place:${me(ctx)}`)
  const mine = await myPlace(ctx)
  if (!mine)
    return
  const tableId = typeof mine.table === 'object' ? mine.table.id : mine.table
  await leaveGroup(ctx.req, { scope: TABLE_GROUP, groupId: tableId, userId: me(ctx), now })
  await closeIfEmpty(ctx.req, tableId, now)
}

const startAction = defineAction({
  path: '/trial/start',
  ...moves,
  handler: async (ctx) => {
    const name = nameFrom(ctx)
    const now = serverNow(ctx.req)
    await leaveMine(ctx, now)
    const code = await createInviteCode(ctx.req, { collection: 'trial-tables', field: 'code' })
    const table = await ctx.payload.create({ collection: 'trial-tables', data: { code }, ...all, req: ctx.req })
    await joinGroup(ctx.req, { scope: TABLE_GROUP, groupId: table.id, userId: me(ctx), maxMembers: TABLE_PLACES, now, data: { name, settledTo: weekAt(now) } })
    return { status: 201, body: await tableBody(ctx) }
  },
})

const joinAction = defineAction({
  path: '/trial/join',
  ...moves,
  handler: async (ctx) => {
    const name = nameFrom(ctx)
    const now = serverNow(ctx.req)
    const table = await findByInviteCode<{ id: number }>(ctx.req, { collection: 'trial-tables', field: 'code', code: ctx.body.code, where: { closedAt: { exists: false } } })
    if (!table)
      throw refuse('no-table', 'There’s no table with that code. Check it with whoever sent it.', 404)
    const mine = await myPlace(ctx)
    const isMine = mine !== undefined && (typeof mine.table === 'object' ? mine.table.id : mine.table) === table.id
    if (!isMine)
      await leaveMine(ctx, now)
    await joinGroup(ctx.req, { scope: TABLE_GROUP, groupId: table.id, userId: me(ctx), maxMembers: TABLE_PLACES, now, data: { name, settledTo: weekAt(now) } })
    return { body: await tableBody(ctx) }
  },
})

const leaveAction = defineAction({
  path: '/trial/leave',
  ...moves,
  handler: async (ctx) => {
    await leaveMine(ctx, serverNow(ctx.req))
    return { body: await tableBody(ctx) }
  },
})

const goAction = defineAction({
  path: '/trial/go',
  rateLimit: { limit: 30, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const { week, go, seconds, lost } = ctx.body
    const sent = { week, go, seconds, lost } as SentGo
    const isShaped = isDayKey(week) && [go, seconds, lost].every(value => typeof value === 'number' && Number.isFinite(value))
    if (!isShaped || !isPossible(sent))
      throw refuse('bad-go', 'That can’t have happened.')
    if (!canStillSend(sent.week, serverNow(ctx.req)))
      throw refuse('week-over', 'That trial has finished.', 409)
    await lockName(ctx.req, `trial-go:${me(ctx)}`)
    const mine = { owner: { equals: me(ctx) }, week: { equals: sent.week }, go: { equals: sent.go } }
    const { totalDocs } = await ctx.payload.count({ collection: 'trial-goes', where: mine, overrideAccess: true, req: ctx.req })
    if (totalDocs === 0)
      await ctx.payload.create({ collection: 'trial-goes', data: { owner: me(ctx), ...sent } as never, ...all, req: ctx.req })
    return { body: await tableBody(ctx) }
  },
})

const tableAction = defineAction({
  path: '/trial/table',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async ctx => ({ body: await tableBody(ctx) }),
})

export const trialActions = [startAction, joinAction, leaveAction, goAction, tableAction]

/** Somebody deleting everything leaves their table as `/trial/leave` does. Their rows are deleted straight after. */
export const leaveTable: OwnerLeavingHook = async ({ payload, req, ownerId }) => {
  if (!req)
    return
  const places = await payload.find({ collection: 'trial-places', where: { and: [{ owner: { equals: toPayloadId(payload, ownerId) } }, { leftAt: { exists: false } }] }, ...all, pagination: false, req })
  for (const { table } of places.docs)
    await closeIfEmpty(req, typeof table === 'object' ? table.id : table, serverNow(req), ownerId)
}
