import type { Payload, PayloadRequest } from 'payload'
import type { EntitlementFacts, EntitlementRow } from './ledger'
import { findAll } from '../find-all'
import { entitlementAfter } from './ledger'

type Id = string | number

/** An entitlement row, as far as choosing between two goes. */
interface Held {
  active: boolean
  expiresAt?: string | null
}

/**
 * Which of two entitlements of the same name gives more right now: one in force (active, and not past its expiry)
 * beats one that is not; between two in force, permanent access beats an expiry, and a later expiry an earlier one.
 * Ties keep the account's own (`kept`).
 */
export function strongerEntitlement<T extends Held>(kept: T, incoming: T, now: number): T {
  const until = (row: Held) => (!row.active ? -1 : row.expiresAt ? Date.parse(row.expiresAt) : Number.POSITIVE_INFINITY)
  const inForce = (row: Held) => until(row) > now
  if (inForce(kept) !== inForce(incoming))
    return inForce(incoming) ? incoming : kept
  return until(incoming) > until(kept) ? incoming : kept
}

async function entitlementOf(payload: Payload, owner: Id, entitlement: string, req?: PayloadRequest) {
  const found = await payload.find({
    collection: 'entitlements',
    where: { and: [{ owner: { equals: owner } }, { entitlement: { equals: entitlement } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    ...(req ? { req } : {}),
  })
  return found.docs[0]
}

/** Gives everything one user is entitled to to another: one row per name there, the stronger of the two. */
export async function moveEntitlements(payload: Payload, from: Id, to: Id, req?: PayloadRequest, now = Date.now()) {
  const inTx = req ? { req } : {}
  const entitlements = await findAll(payload, { collection: 'entitlements', where: { owner: { equals: from } }, depth: 0, overrideAccess: true, ...inTx })
  for (const entitlement of entitlements) {
    const kept = await entitlementOf(payload, to, entitlement.entitlement, req)
    if (!kept) {
      await payload.update({ collection: 'entitlements', id: entitlement.id, data: { owner: to } as never, overrideAccess: true, depth: 0, ...inTx })
      continue
    }
    if (strongerEntitlement(kept as unknown as Held, entitlement as unknown as Held, now) !== (kept as unknown as Held)) {
      const { active, expiresAt, productId, store, lastEventId } = entitlement
      await payload.update({ collection: 'entitlements', id: kept.id, data: { active, expiresAt, productId, store, lastEventId }, overrideAccess: true, depth: 0, ...inTx })
    }
    await payload.delete({ collection: 'entitlements', id: entitlement.id, overrideAccess: true, depth: 0, ...inTx })
  }
}

/** Writes what an event does to one of a user's entitlements, if it does anything (`entitlementAfter`). */
export async function upsertEntitlement(payload: Payload, req: PayloadRequest, owner: Id, entitlement: string, event: EntitlementFacts & { id: string, store?: string | null }, active: boolean) {
  const existing = await entitlementOf(payload, owner, entitlement, req)
  const next = entitlementAfter(existing as unknown as EntitlementRow | undefined, event, active)
  if (!next)
    return
  const data = { owner, entitlement, ...next, productId: event.product_id ?? null, store: event.store ?? null, lastEventId: event.id }
  if (existing)
    await payload.update({ collection: 'entitlements', id: existing.id, data: data as never, overrideAccess: true, req })
  else
    await payload.create({ collection: 'entitlements', data: data as never, overrideAccess: true, req })
}
