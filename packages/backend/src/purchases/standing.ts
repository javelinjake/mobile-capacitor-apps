import type { Payload, PayloadRequest } from 'payload'
import type { PurchaseRecord } from './ledger'
import { findAll } from '../find-all'
import { CARRY_TYPE, sameTransaction, transactionKey, transactionState } from './ledger'

type Id = string | number

/** A purchase a user holds: paid, not refunded, and not carried on to anyone else. */
export interface StandingPurchase {
  /** The transaction's identity (`transactionKey`). */
  key: string
  /** The row that pays it: the purchase itself, a reversed refund, or a carry from a guest. */
  record: PurchaseRecord
  /** What the app said it paid, to pay again somewhere else or take back on a refund. */
  granted: unknown
}

function storeOf(record: PurchaseRecord) {
  const store = (record.payload as { store?: unknown } | null | undefined)?.store
  return typeof store === 'string' ? store : undefined
}

function keyOf(record: PurchaseRecord) {
  return transactionKey({ id: record.eventId, transaction_id: record.transactionId, environment: record.environment, store: storeOf(record) })
}

const carryId = (key: string, to: Id) => `carry:${key}:${to}`

/**
 * The purchases `userId` holds now, newest first: for each transaction they appear on, the newest payment or refund
 * on it (anyone's) is a payment to them. A purchase carried on to an account is the account's, not the guest's, so
 * carrying again (a link retried after a failure) finds nothing more to carry.
 */
export async function standingPurchases(payload: Payload, userId: Id, req?: PayloadRequest): Promise<StandingPurchase[]> {
  const mine = await findAll(payload, { collection: 'purchase-events', where: { appUserId: { equals: String(userId) } }, sort: ['-createdAt', '-id'], depth: 0, overrideAccess: true, ...(req ? { req } : {}) }) as unknown as PurchaseRecord[]
  const seen = new Set<string>()
  const standing: StandingPurchase[] = []
  for (const record of mine) {
    const key = keyOf(record)
    if (seen.has(key))
      continue
    seen.add(key)

    let state
    if (record.transactionId) {
      const facts = { transaction_id: record.transactionId, environment: record.environment, store: storeOf(record) }
      const history = ((await payload.find({ collection: 'purchase-events', where: { transactionId: { equals: record.transactionId } }, sort: ['-createdAt', '-id'], limit: 100, depth: 0, overrideAccess: true, ...(req ? { req } : {}) })).docs as unknown as PurchaseRecord[])
        .filter(entry => sameTransaction(entry, facts))
      state = transactionState(history)
    }
    else {
      // A purchase with no transaction id is its own transaction: carried once, by the row that says so.
      const carried = await payload.count({ collection: 'purchase-events', where: { eventId: { like: `carry:${key}:` } }, overrideAccess: true, ...(req ? { req } : {}) })
      state = carried.totalDocs > 0 ? { status: 'unpaid' as const } : transactionState(mine.filter(entry => keyOf(entry) === key))
    }
    if (state.status === 'paid' && state.record.appUserId === String(userId))
      standing.push({ key, record: state.record, granted: state.record.granted })
  }
  return standing
}

/**
 * Records that a guest's purchase now belongs to the account it signed in to: a refund later takes it back from the
 * account (where the app paid it, or where the guest's save moved), and the guest no longer holds it. Written once
 * per purchase and account; call it in the same transaction as anything the app pays for it.
 */
export async function recordCarried(payload: Payload, req: PayloadRequest | undefined, purchase: StandingPurchase, fromId: Id, toId: Id) {
  const eventId = carryId(purchase.key, toId)
  const exists = await payload.count({ collection: 'purchase-events', where: { eventId: { equals: eventId } }, overrideAccess: true, ...(req ? { req } : {}) })
  if (exists.totalDocs > 0)
    return
  const { record } = purchase
  await payload.create({
    collection: 'purchase-events',
    overrideAccess: true,
    ...(req ? { req } : {}),
    data: {
      eventId,
      type: CARRY_TYPE,
      appUserId: String(toId),
      transactionId: record.transactionId ?? null,
      environment: record.environment ?? null,
      result: 'applied',
      granted: (purchase.granted ?? null) as never,
      payload: { store: storeOf(record) ?? null, carriedFrom: String(fromId), sourceEventId: record.eventId },
    },
  })
}
