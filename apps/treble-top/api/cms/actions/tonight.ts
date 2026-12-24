import type { ActionContext } from '@ld/backend'
import type { TableDoc } from '../tables/data'
import { createInviteCode, defineAction, findByInviteCode, joinGroup, leaveGroup, lockRows, serverNow } from '@ld/backend'
import { checkNight, decodeRecord, isTonightSomewhere, RULES, TABLE, tidyName } from '@ld/treble-top-core'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { TABLE_GROUP } from '../collections/tables'
import { me, myTableIds, refuse, tablesFor } from '../tables/data'
import { closeIfEmpty } from '../tables/leaving'

// Tonight’s run and its tables: start one, join one with a code, leave, put a score up, and see how it stands.

const HOUR = 3_600_000
const moves = { rateLimit: { limit: 20, windowMs: HOUR } }

/** The phone says which date it is there. It has to be that date somewhere in the world. */
function requireTonight(ctx: ActionContext): string {
  const { date } = ctx.body
  const serverDate = new Date(serverNow(ctx.req)).toISOString().slice(0, 10)
  if (typeof date !== 'string' || !isTonightSomewhere(date, serverDate))
    throw refuse('not-tonight', 'That night’s table has been wiped.')
  return date
}

function requireName(typed: unknown, longest: number): string {
  const name = tidyName(typed, longest)
  if (!name || hasBlockedWord(name))
    throw refuse('bad-name', 'Pick a different name.')
  return name
}

async function sitDown(ctx: ActionContext, table: TableDoc, name: string) {
  const mine = await myTableIds(ctx)
  if (!mine.includes(table.id) && mine.length >= TABLE.mostTables)
    throw refuse('too-many-tables', `You can be at ${TABLE.mostTables} tables. Leave one first.`)
  await joinGroup(ctx.req, { scope: TABLE_GROUP, groupId: table.id, userId: me(ctx), maxMembers: TABLE.mostSeats, data: { name }, now: serverNow(ctx.req) })
}

export const startTableAction = defineAction({
  path: '/tonight/start-table',
  ...moves,
  handler: async (ctx) => {
    const date = requireTonight(ctx)
    const name = requireName(ctx.body.name, TABLE.longestName)
    const tableName = requireName(ctx.body.table, TABLE.longestTableName)
    const inviteCode = await createInviteCode(ctx.req, { collection: 'tables', field: 'inviteCode' })
    const table = await ctx.payload.create({ collection: 'tables', data: { name: tableName, inviteCode } as never, depth: 0, overrideAccess: true, req: ctx.req })
    await sitDown(ctx, table as unknown as TableDoc, name)
    return { status: 201, body: await tablesFor(ctx, date) }
  },
})

export const joinTableAction = defineAction({
  path: '/tonight/join',
  ...moves,
  handler: async (ctx) => {
    const date = requireTonight(ctx)
    const name = requireName(ctx.body.name, TABLE.longestName)
    const table = await findByInviteCode<TableDoc>(ctx.req, { collection: 'tables', field: 'inviteCode', code: ctx.body.code, where: { closedAt: { exists: false } } })
    if (!table)
      throw refuse('no-such-table', 'There’s no table with that code.', 404)
    await sitDown(ctx, table as TableDoc, name)
    return { body: await tablesFor(ctx, date) }
  },
})

export const leaveTableAction = defineAction({
  path: '/tonight/leave',
  ...moves,
  handler: async (ctx) => {
    const date = requireTonight(ctx)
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
 * Puts tonight’s score up. The phone sends its darts, not its score: the server plays the run again with the same rules
 * and works it out. It can’t tell whether the darts were really thrown. The first one in is the one that counts.
 */
export const putUpScoreAction = defineAction({
  path: '/tonight/score',
  ...moves,
  handler: async (ctx) => {
    const date = requireTonight(ctx)
    if (ctx.body.rules !== RULES)
      throw refuse('other-rules', 'Update Treble Top to put tonight’s score up.', 409)
    const record = decodeRecord(ctx.body.run)
    const result = record && checkNight(date, record)
    if (!result)
      throw refuse('bad-run', 'That run doesn’t add up.')
    await lockRows(ctx.req, 'users', 'id', me(ctx))
    const { totalDocs } = await ctx.payload.count({ collection: 'nights', where: { and: [{ owner: { equals: me(ctx) } }, { date: { equals: date } }] }, overrideAccess: true, req: ctx.req })
    if (totalDocs === 0)
      await ctx.payload.create({ collection: 'nights', data: { owner: me(ctx), date, ...result } as never, depth: 0, overrideAccess: true, req: ctx.req })
    return { body: await tablesFor(ctx, date) }
  },
})

export const tablesAction = defineAction({
  path: '/tonight/tables',
  idempotent: false,
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async ctx => ({ body: await tablesFor(ctx, requireTonight(ctx)) }),
})

export const tonightActions = [startTableAction, joinTableAction, leaveTableAction, putUpScoreAction, tablesAction]
