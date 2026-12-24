import type { ActionContext } from '@ld/backend'
import type { NightResult, TableRefusal, TablesResponse, TableView } from '@ld/treble-top-core'
import { toPayloadId } from '@ld/backend'
import { compareNights } from '@ld/treble-top-core'
import { APIError } from 'payload'

// Reading tables and who is at them. Server code reads with overrideAccess and decides for itself what to answer: a
// player sees the tables they are at, and nobody else’s.

type Ref = number | { id: number }
const idOf = (ref: Ref) => typeof ref === 'object' ? ref.id : ref

export interface TableDoc { id: number, name: string, inviteCode: string }
interface SeatDoc { id: number, owner: Ref, table: Ref, name: string, joinedAt: string }
interface NightDoc extends NightResult { owner: Ref, date: string }

/** Every read here is a few tables of at most 20 seats. The cap only stops a runaway one. */
const all = { depth: 0, pagination: false, limit: 1000, overrideAccess: true } as const

export function refuse(code: TableRefusal, message: string, status = 400): APIError {
  return new APIError(message, status, { code }, true)
}

/** Payload’s id for the caller. Better Auth’s is a string. */
export const me = (ctx: ActionContext) => Number(toPayloadId(ctx.payload, ctx.user.id))

/** The caller’s tables, in the order they sat down at them. */
export async function myTableIds(ctx: ActionContext): Promise<number[]> {
  const { docs } = await ctx.payload.find({
    collection: 'table-seats',
    where: { and: [{ owner: { equals: me(ctx) } }, { leftAt: { exists: false } }] },
    sort: 'joinedAt',
    ...all,
    req: ctx.req,
  })
  return (docs as unknown as SeatDoc[]).map(seat => idOf(seat.table))
}

async function seatsAt(ctx: ActionContext, tables: number[]): Promise<SeatDoc[]> {
  const { docs } = await ctx.payload.find({ collection: 'table-seats', where: { and: [{ table: { in: tables } }, { leftAt: { exists: false } }] }, ...all, req: ctx.req })
  return docs as unknown as SeatDoc[]
}

async function nightsOf(ctx: ActionContext, owners: number[], date: string): Promise<Map<number, NightResult>> {
  const { docs } = await ctx.payload.find({ collection: 'nights', where: { and: [{ owner: { in: owners } }, { date: { equals: date } }] }, ...all, req: ctx.req })
  return new Map((docs as unknown as NightDoc[]).map(({ owner, matchesWon, dartsUsed }) => [idOf(owner), { matchesWon, dartsUsed }]))
}

function viewOf(table: TableDoc, seats: SeatDoc[], nights: Map<number, NightResult>, self: number): TableView {
  const people = seats.map(seat => ({ name: seat.name, isMe: idOf(seat.owner) === self, night: nights.get(idOf(seat.owner)) }))
  return {
    id: String(table.id),
    name: table.name,
    code: table.inviteCode,
    rows: people.flatMap(({ name, isMe, night }) => night ? [{ name, isMe, ...night }] : []).sort(compareNights),
    stillToPlay: people.flatMap(({ name, isMe, night }) => night ? [] : [{ name, isMe }]).sort((a, b) => a.name.localeCompare(b.name)),
  }
}

/** The caller’s tables as they stand on this date. */
export async function tablesFor(ctx: ActionContext, date: string): Promise<TablesResponse> {
  const ids = await myTableIds(ctx)
  if (ids.length === 0)
    return { date, tables: [] }
  const { docs } = await ctx.payload.find({ collection: 'tables', where: { id: { in: ids } }, ...all, req: ctx.req })
  const byId = new Map((docs as unknown as TableDoc[]).map(table => [table.id, table]))
  const seats = await seatsAt(ctx, ids)
  const nights = await nightsOf(ctx, [...new Set(seats.map(seat => idOf(seat.owner)))], date)
  return {
    date,
    tables: ids.flatMap((id) => {
      const table = byId.get(id)
      return table ? [viewOf(table, seats.filter(seat => idOf(seat.table) === id), nights, me(ctx))] : []
    }),
  }
}
