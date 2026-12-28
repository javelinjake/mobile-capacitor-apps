import type { OwnerLeavingHook } from '@ld/backend'
import type { Reads } from '../race/shared'
import { activeMemberships, lockRows, memberOf, serverNow } from '@ld/backend'
import { CREW_GROUP } from '../collections/crews'
import { server } from '../race/shared'
import { crewsOf } from './crews'

/** Closes a group once nobody is left in it, so its link stops working. `leaver` counts as gone already. */
export async function closeIfEmpty({ payload, req }: Reads, crewId: number, now: number, leaver?: number) {
  const left = (await activeMemberships(req, CREW_GROUP, crewId)).filter(row => Number(memberOf(row)) !== leaver)
  if (left.length === 0)
    await payload.update({ collection: 'crews', id: crewId, data: { closedAt: new Date(now).toISOString() }, ...server, req })
}

/** Somebody deleting their account leaves every group first. Their places and laps are deleted straight after. */
export const leaveEveryCrew: OwnerLeavingHook = async ({ payload, req, ownerId }) => {
  if (!req)
    return
  const ctx = { payload, req }
  for (const crew of await crewsOf(ctx, Number(ownerId))) {
    await lockRows(req, 'crews', 'id', crew.id)
    await closeIfEmpty(ctx, crew.id, serverNow(req), Number(ownerId))
  }
}
