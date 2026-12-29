import type { ActionContext } from '@ld/backend'
import type { TableDoc } from '../tables/data'
import { createInviteCode, defineAction, findByInviteCode, joinGroup, leaveGroup, lockRows, serverNow } from '@ld/backend'
import { isOnSomewhere, isSunday, playFair, readMoves, resultOf, RULES, TABLE, tidyName, writeMoves } from '@ld/flea-market-core'
import { addDays } from '@ld/utils/date/local-time'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { TABLE_GROUP } from '../collections/tables'
import { me, myTableIds, refuse, tablesFor } from '../tables/data'
import { closeIfEmpty } from '../tables/leaving'

// The Sunday fair and its tables: start one, join one with a code, leave, send a Sunday in, and see how it stands.

const HOUR = 3_600_000
const changes = { rateLimit: { limit: 20, windowMs: HOUR } }

/** How far back a table can be looked at: the last Sunday, whatever day it is now. */
const A_WEEK = 7

const serverDate = (ctx: ActionContext) => new Date(serverNow(ctx.req)).toISOString().slice(0, 10)

const wrongDay = () => refuse('not-sunday', 'That Sunday’s table has been wiped.')

/** The phone says which Sunday it is looking at. It has to be this week’s. */
function requireSunday(ctx: ActionContext): string {
  const { date } = ctx.body
  const today = serverDate(ctx)
  if (typeof date !== 'string' || !isSunday(date) || date < addDays(today, -A_WEEK) || date > addDays(today, 1))
    throw wrongDay()
  return date
}

function requireName(typed: unknown, longest: number): string {
  const name = tidyName(typed, longest)
  if (!name || hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different name.')
  return name
}

/** The table with this code, if anybody is still at it. */
const findTable = (ctx: ActionContext, code: unknown) => findByInviteCode<TableDoc>(ctx.req, { collection: 'tables', field: 'inviteCode', code, where: { closedAt: { exists: false } } })

const noSuchTable = () => refuse('no-such-table', 'There’s no table with that code.', 404)

async function sitDown(ctx: ActionContext, table: TableDoc, name: string) {
  const mine = await myTableIds(ctx)
  if (!mine.includes(table.id) && mine.length >= TABLE.mostTables)
    throw refuse('too-many-tables', `You can be at ${TABLE.mostTables} tables. Leave one first.`)
  await joinGroup(ctx.req, { scope: TABLE_GROUP, groupId: table.id, userId: me(ctx), maxMembers: TABLE.mostSeats, data: { name }, now: serverNow(ctx.req) })
  // Whoever was last there may have left while this waited for the table. Throwing takes the seat back.
  if (!await findTable(ctx, table.inviteCode))
    throw noSuchTable()
}

export const startTableAction = defineAction({
  path: '/fair/start-table',
  ...changes,
  handler: async (ctx) => {
    const date = requireSunday(ctx)
    const name = requireName(ctx.body.name, TABLE.longestName)
    const tableName = requireName(ctx.body.table, TABLE.longestTableName)
    const inviteCode = await createInviteCode(ctx.req, { collection: 'tables', field: 'inviteCode' })
    const table = await ctx.payload.create({ collection: 'tables', data: { name: tableName, inviteCode } as never, depth: 0, overrideAccess: true, req: ctx.req })
    await sitDown(ctx, table as unknown as TableDoc, name)
    return { status: 201, body: await tablesFor(ctx, date) }
  },
})

export const joinTableAction = defineAction({
  path: '/fair/join',
  ...changes,
  handler: async (ctx) => {
    const date = requireSunday(ctx)
    const name = requireName(ctx.body.name, TABLE.longestName)
    const table = await findTable(ctx, ctx.body.code)
    if (!table)
      throw noSuchTable()
    await sitDown(ctx, table, name)
    return { body: await tablesFor(ctx, date) }
  },
})

export const leaveTableAction = defineAction({
  path: '/fair/leave',
  ...changes,
  handler: async (ctx) => {
    const date = requireSunday(ctx)
    const table = Number(ctx.body.table)
    // The same answer whether the table is somebody else’s or was never there.
    if (!(await myTableIds(ctx)).includes(table))
      throw refuse('no-such-table', 'You’re not at that table.', 404)
    await lockRows(ctx.req, 'tables', 'id', table)
    await leaveGroup(ctx.req, { scope: TABLE_GROUP, groupId: table, userId: me(ctx), now: serverNow(ctx.req) })
    await closeIfEmpty({ payload: ctx.payload, req: ctx.req, table })
    return { body: await tablesFor(ctx, date) }
  },
})

/**
 * Sends a Sunday in. The phone says what was done, not what it took: the server plays the day again with the same rules
 * and works it out. It has to still be Sunday somewhere. The first one in is the one that counts.
 */
export const sendFairAction = defineAction({
  path: '/fair/send',
  ...changes,
  handler: async (ctx) => {
    const date = requireSunday(ctx)
    if (!isOnSomewhere(date, serverDate(ctx)))
      throw wrongDay()
    if (ctx.body.rules !== RULES)
      throw refuse('other-rules', 'Update Flea Market to put your Sunday on the table.', 409)
    const moves = readMoves(ctx.body.moves)
    const day = moves && playFair(date, moves)
    if (!day)
      throw refuse('bad-fair', 'That Sunday doesn’t add up.')
    await lockRows(ctx.req, 'users', 'id', me(ctx))
    const { totalDocs } = await ctx.payload.count({ collection: 'fairs', where: { and: [{ owner: { equals: me(ctx) } }, { date: { equals: date } }] }, overrideAccess: true, req: ctx.req })
    if (totalDocs === 0) {
      const { best, ...result } = resultOf(day)
      const data = { owner: me(ctx), date, ...result, bestWho: best?.who, bestPrice: best?.price, moves: writeMoves(moves) }
      await ctx.payload.create({ collection: 'fairs', data: data as never, depth: 0, overrideAccess: true, req: ctx.req })
    }
    return { body: await tablesFor(ctx, date) }
  },
})

export const tablesAction = defineAction({
  path: '/fair/tables',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async ctx => ({ body: await tablesFor(ctx, requireSunday(ctx)) }),
})

export const fairActions = [startTableAction, joinTableAction, leaveTableAction, sendFairAction, tablesAction]
