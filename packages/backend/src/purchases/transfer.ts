import type { Payload, PayloadRequest } from 'payload'
import type { PurchaseRecord } from './ledger'
import { moveEntitlements, upsertEntitlement } from './entitlements'
import { recordCarried, standingPurchases } from './standing'

type Id = string | number

/**
 * RevenueCat's TRANSFER: somebody tapped "Restore a purchase" signed in as a different user from the one who paid (a
 * new phone, or a guest made after reinstalling). It names the users and nothing else, not even what was bought.
 */
export interface TransferEvent {
  id: string
  type: 'TRANSFER'
  transferred_from: string[]
  transferred_to: string[]
  store?: string
  environment?: string
  [key: string]: unknown
}

export function parseTransfer(event: { id?: unknown, type?: unknown, transferred_from?: unknown, transferred_to?: unknown }): TransferEvent | undefined {
  const ids = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(id => typeof id === 'string')
  return typeof event.id === 'string' && event.type === 'TRANSFER' && ids(event.transferred_from) && ids(event.transferred_to)
    ? event as TransferEvent
    : undefined
}

interface PaidFor {
  id: string
  entitlements: string[]
  product_id?: string | null
  expiration_at_ms?: number | null
  store?: string | null
}

/** What a payment gave, from the event that paid it: a carry only says which event it carried on. */
async function paidFor(payload: Payload, req: PayloadRequest, record: PurchaseRecord): Promise<PaidFor | undefined> {
  let row: PurchaseRecord | undefined = record
  // A purchase carried from guest to guest points back one step at a time.
  for (let step = 0; row && step < 10; step++) {
    const facts = row.payload as { entitlement_ids?: string[] | null, entitlement_id?: string | null, sourceEventId?: string } & Omit<PaidFor, 'id' | 'entitlements'> | null | undefined
    const source = facts?.sourceEventId
    if (!source) {
      const entitlements = facts?.entitlement_ids?.length ? facts.entitlement_ids : facts?.entitlement_id ? [facts.entitlement_id] : []
      return { id: row.eventId, entitlements, product_id: facts?.product_id, expiration_at_ms: facts?.expiration_at_ms, store: facts?.store }
    }
    row = (await payload.find({ collection: 'purchase-events', where: { eventId: { equals: source } }, limit: 1, depth: 0, overrideAccess: true, req })).docs[0] as unknown as PurchaseRecord | undefined
  }
  return undefined
}

/**
 * Hands one user's purchases to another, as the store now has it. Everything they were entitled to moves, and each
 * payment for an entitlement is recorded as the new user's, so a refund later takes it back from them. It works from
 * the payments when the first account has been deleted and its entitlements with it: what somebody paid for is theirs.
 *
 * Payments that gave no entitlement (coins, a pack) stay where they were spent. So does any the app paid something of
 * its own for: that is still in the first user's save, and a refund must not take from somebody what they never got.
 */
export async function transferPurchases(payload: Payload, req: PayloadRequest, from: { appUserId: string, userId?: Id }, toId: Id) {
  if (from.userId !== undefined)
    await moveEntitlements(payload, from.userId, toId, req)
  for (const purchase of await standingPurchases(payload, from.appUserId, req)) {
    const paid = await paidFor(payload, req, purchase.record)
    if (!paid || paid.entitlements.length === 0)
      continue
    for (const entitlement of paid.entitlements)
      await upsertEntitlement(payload, req, toId, entitlement, paid, true)
    if (purchase.granted === null || purchase.granted === undefined)
      await recordCarried(payload, req, purchase, from.appUserId, toId)
  }
}
