import type { ActionContext } from '@ld/backend'
import type { FairResult, PersonId, TableRefusal, TablesResponse, TableView } from '@ld/flea-market-core'
import { toPayloadId } from '@ld/backend'
import { compareFairs } from '@ld/flea-market-core'
import { APIError } from 'payload'

// Reading tables and who is at them. Server code reads with overrideAccess and decides for itself what to answer: a
// player sees the tables they are at, and nobody else’s.

type Ref = number | { id: number }
const idOf = (ref: Ref) => typeof ref === 'object' ? ref.id : ref

export interface TableDoc { id: number, name: string, inviteCode: string }
interface SeatDoc { id: number, owner: Ref, table: Ref, name: string, joinedAt: string }
interface FairDoc {
  owner: Ref
  takings: number
  sold: number
  walked: number
  bestWho?: PersonId | null
  bestPrice?: number | null
  tookEveryFirstOffer: boolean
  moves?: string | null
}

/** A finished Sunday, and what was done to get it. */
type Finished = FairResult & { moves: string }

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
    sort: ['joinedAt', 'id'],
    ...all,
    req: ctx.req,
  })
  return (docs as unknown as SeatDoc[]).map(seat => idOf(seat.table))
}

async function seatsAt(ctx: ActionContext, tables: number[]): Promise<SeatDoc[]> {
  const { docs } = await ctx.payload.find({ collection: 'table-seats', where: { and: [{ table: { in: tables } }, { leftAt: { exists: false } }] }, ...all, req: ctx.req })
  return docs as unknown as SeatDoc[]
}

function finished({ takings, sold, walked, bestWho, bestPrice, tookEveryFirstOffer, moves }: FairDoc): Finished {
  return {
    takings,
    sold,
    walked,
    best: bestWho ? { who: bestWho, price: bestPrice ?? 0 } : null,
    tookEveryFirstOffer,
    moves: moves ?? '',
  }
}

async function fairsOf(ctx: ActionContext, owners: number[], date: string): Promise<Map<number, Finished>> {
  const { docs } = await ctx.payload.find({ collection: 'fairs', where: { and: [{ owner: { in: owners } }, { date: { equals: date } }] }, ...all, req: ctx.req })
  return new Map((docs as unknown as FairDoc[]).map(doc => [idOf(doc.owner), finished(doc)]))
}

/**
 * What the others did is kept back until this player has had their own go, or it would be a list of answers. That goes
 * for their best price too: the same people turn up for everybody, so it says how high one of them will go.
 */
function viewOf(table: TableDoc, seats: SeatDoc[], fairs: Map<number, Finished>, self: number): TableView {
  const hasPlayed = fairs.has(self)
  const people = seats.map(seat => ({ name: seat.name, isMe: idOf(seat.owner) === self, fair: fairs.get(idOf(seat.owner)) }))
  return {
    id: String(table.id),
    name: table.name,
    code: table.inviteCode,
    rows: people.flatMap(({ name, isMe, fair }) => fair ? [{ name, isMe, ...fair, ...hasPlayed ? {} : { best: null, moves: null } }] : []).sort(compareFairs),
    stillToPlay: people.flatMap(({ name, isMe, fair }) => fair ? [] : [{ name, isMe }]).sort((a, b) => a.name.localeCompare(b.name)),
  }
}

/** The caller’s tables as they stand for this Sunday. */
export async function tablesFor(ctx: ActionContext, date: string): Promise<TablesResponse> {
  const ids = await myTableIds(ctx)
  if (ids.length === 0)
    return { date, tables: [] }
  const { docs } = await ctx.payload.find({ collection: 'tables', where: { id: { in: ids } }, ...all, req: ctx.req })
  const byId = new Map((docs as unknown as TableDoc[]).map(table => [table.id, table]))
  const seats = await seatsAt(ctx, ids)
  const fairs = await fairsOf(ctx, [...new Set([me(ctx), ...seats.map(seat => idOf(seat.owner))])], date)
  return {
    date,
    tables: ids.flatMap((id) => {
      const table = byId.get(id)
      return table ? [viewOf(table, seats.filter(seat => idOf(seat.table) === id), fairs, me(ctx))] : []
    }),
  }
}
