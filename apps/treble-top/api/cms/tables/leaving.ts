import type { OwnerLeavingHook } from '@ld/backend'
import type { Payload, PayloadRequest } from 'payload'
import { activeMemberships, lockRows, serverNow } from '@ld/backend'
import { TABLE_GROUP } from '../collections/tables'

type Id = number | string
const idOf = (ref: Id | { id: Id }) => typeof ref === 'object' ? ref.id : ref

/** Closes a table once nobody but this player is left at it. Lock the table first. */
export async function closeIfEmpty({ payload, req, table, without }: { payload: Payload, req: PayloadRequest, table: Id, without?: Id }) {
  const seats = await activeMemberships(req, TABLE_GROUP, table)
  if (seats.some(seat => String(idOf(seat.owner as Id | { id: Id })) !== String(without)))
    return
  await payload.update({ collection: 'tables', id: table, data: { closedAt: new Date(serverNow(req)).toISOString() } as never, depth: 0, overrideAccess: true, req })
}

/** Somebody has deleted their name and scores. Their seats go with the rest of their rows, straight after this. */
export const leaveEveryTable: OwnerLeavingHook = async ({ payload, req, ownerId }) => {
  if (!req)
    return
  const { docs } = await payload.find({
    collection: 'table-seats',
    where: { and: [{ owner: { equals: ownerId } }, { leftAt: { exists: false } }] },
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  })
  for (const seat of docs) {
    const table = idOf(seat.table)
    await lockRows(req, 'tables', 'id', table)
    await closeIfEmpty({ payload, req, table, without: ownerId })
  }
}
