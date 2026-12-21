/**
 * What a store transaction's history says has happened to it, and what a new event may do about it. Pure: the webhook
 * reads the history inside its transaction, under a lock on the transaction, and asks these what to do.
 *
 * A transaction is paid at most once: `unpaid → paid` on a purchase, `paid → refunded` on a refund, `refunded → paid`
 * on a reversed refund. Anything else (a second purchase event for the same transaction, a refund of something never
 * paid or already refunded) changes nothing and is recorded with the reason.
 */

/** The fields of a `purchase-events` row these read. */
export interface PurchaseRecord {
  eventId: string
  type: string
  appUserId?: string | null
  transactionId?: string | null
  environment?: string | null
  result: string
  granted?: unknown
  payload?: unknown
}

/** The fields of a RevenueCat event these read. */
export interface PurchaseEventFacts {
  id: string
  type: string
  app_user_id: string
  original_app_user_id?: string | null
  aliases?: string[] | null
  transferred_from?: string[] | null
  transaction_id?: string | null
  environment?: string | null
  store?: string | null
  cancel_reason?: string | null
}

/** The type of the row written when a guest's standing purchase is handed to the account it signed in to. */
export const CARRY_TYPE = 'CARRY'

/** The events that mean the store has been paid for a one-off product. */
const PAID = new Set(['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE'])

/** RevenueCat sends a refund, for a one-off purchase as for a subscription, as a CANCELLATION from customer support. */
export const isRefund = (event: Pick<PurchaseEventFacts, 'type' | 'cancel_reason'>) => event.type === 'CANCELLATION' && event.cancel_reason === 'CUSTOMER_SUPPORT'

/** `PRODUCTION` unless the store said sandbox. Rows written before the environment was kept count as production. */
const environmentOf = (environment: string | null | undefined) => environment === 'SANDBOX' ? 'SANDBOX' : 'PRODUCTION'

function recordStore(record: PurchaseRecord): string | undefined {
  const store = (record.payload as { store?: unknown } | null | undefined)?.store
  return typeof store === 'string' && store ? store : undefined
}

/**
 * The identity a payment is kept under: the store's transaction id within its store and environment, so a sandbox
 * transaction never stands for a production one. A paid event with no transaction id is its own transaction (paid once
 * per event id); a refund with none cannot be matched to anything.
 */
export function transactionKey(event: Pick<PurchaseEventFacts, 'id' | 'transaction_id' | 'environment' | 'store'>): string {
  const transaction = typeof event.transaction_id === 'string' && event.transaction_id ? event.transaction_id : undefined
  return transaction
    ? `${environmentOf(event.environment)}:${event.store || 'any'}:${transaction}`
    : `event:${event.id}`
}

/** Whether a row belongs to the same transaction as `event` (same id, environment and, where known, store). */
export function sameTransaction(record: PurchaseRecord, event: Pick<PurchaseEventFacts, 'transaction_id' | 'environment' | 'store'>) {
  if (!event.transaction_id || record.transactionId !== event.transaction_id)
    return false
  if (environmentOf(record.environment) !== environmentOf(event.environment))
    return false
  const store = recordStore(record)
  // Rows from before the store was compared still match: one transaction id is unique within a store already.
  return !store || !event.store || store === event.store
}

export type TransactionState
  /** `refundedFirst`: a refund arrived before any payment did (events can come out of order). */
  = | { status: 'unpaid', refundedFirst?: boolean }
    | { status: 'paid', record: PurchaseRecord }
    | { status: 'refunded', record: PurchaseRecord }

/** The rows that can stand for a payment: a purchase, a reversed refund, or a payment carried from a guest. */
const PAYING = new Set([...PAID, 'REFUND_REVERSED', CARRY_TYPE])

/**
 * Where a transaction stands, from its rows newest first: the newest payment or refund decides. Other rows on the
 * transaction (a renewal, an expiry, recorded `applied` because they changed an entitlement) do not.
 */
export function transactionState(history: readonly PurchaseRecord[]): TransactionState {
  let refundedFirst = false
  for (const record of history) {
    if (record.result === 'applied' && PAYING.has(record.type))
      return { status: 'paid', record }
    if (record.result === 'refunded')
      return { status: 'refunded', record }
    // A refund found nothing paid to take back: only ever written for a refund.
    if (record.result === 'not-purchased')
      refundedFirst = true
  }
  return refundedFirst ? { status: 'unpaid', refundedFirst } : { status: 'unpaid' }
}

/** Every RevenueCat user id an event speaks for: the user, and the ids RevenueCat merged into it. */
export function eventUserIds(event: PurchaseEventFacts): Set<string> {
  const ids = new Set<string>([event.app_user_id])
  if (event.original_app_user_id)
    ids.add(event.original_app_user_id)
  for (const list of [event.aliases, event.transferred_from]) {
    for (const id of list ?? []) {
      if (typeof id === 'string')
        ids.add(id)
    }
  }
  return ids
}

/** Who a standing row belongs to, and who it was carried from (a guest that signed in to the account). */
function holders(record: PurchaseRecord): string[] {
  const carriedFrom = (record.payload as { carriedFrom?: unknown } | null | undefined)?.carriedFrom
  return [record.appUserId, typeof carriedFrom === 'string' || typeof carriedFrom === 'number' ? String(carriedFrom) : undefined]
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
}

export type PurchaseDecision
  /** Pay the event's own user for a transaction never paid. */
  = | { kind: 'purchase', owner: string }
  /** Take back `granted` from the user who holds the payment. */
    | { kind: 'refund', owner: string, granted: unknown }
  /** A reversed refund: pay the user the refund was taken from again. */
    | { kind: 'purchase', owner: string, reversal: true }
  /** Not a payment or refund (a renewal, an expiry): entitlements only, for the event's own user. */
    | { kind: 'other', owner: string }
  /** Nothing to do, and why. */
    | { kind: 'none', result: 'already-paid' | 'not-purchased' | 'not-refunded' | 'owner-mismatch' | 'refunded-first' }

/**
 * What an event does to its transaction. A refund or reversal acts on whoever holds the transaction now (the guest
 * that paid, or the account it was carried to), and only when the event speaks for that user: a refund never takes
 * from someone else's club.
 */
export function decidePurchase(event: PurchaseEventFacts, state: TransactionState): PurchaseDecision {
  const speaksFor = (record: PurchaseRecord) => {
    const ids = eventUserIds(event)
    return holders(record).some(id => ids.has(id))
  }

  if (isRefund(event)) {
    if (state.status !== 'paid')
      return { kind: 'none', result: 'not-purchased' }
    if (!speaksFor(state.record))
      return { kind: 'none', result: 'owner-mismatch' }
    return { kind: 'refund', owner: state.record.appUserId!, granted: state.record.granted }
  }
  if (event.type === 'REFUND_REVERSED') {
    if (state.status !== 'refunded')
      return { kind: 'none', result: 'not-refunded' }
    if (!speaksFor(state.record))
      return { kind: 'none', result: 'owner-mismatch' }
    return { kind: 'purchase', owner: state.record.appUserId!, reversal: true }
  }
  if (PAID.has(event.type)) {
    if (state.status !== 'unpaid')
      return { kind: 'none', result: 'already-paid' }
    // The store gave the money back before its payment reached us: paying now would keep both.
    if (state.refundedFirst)
      return { kind: 'none', result: 'refunded-first' }
    return { kind: 'purchase', owner: event.app_user_id }
  }
  return { kind: 'other', owner: event.app_user_id }
}

export interface EntitlementRow {
  active: boolean
  expiresAt?: string | null
  productId?: string | null
}

export interface EntitlementFacts {
  product_id?: string | null
  expiration_at_ms?: number | null
}

/**
 * The entitlement after an event, or `undefined` to leave it. Events can arrive late and out of order, so an event
 * never takes away more than it is about: a grant never shortens access already granted further, and an expiry of an
 * earlier period (a renewal has since arrived) or of another product (a permanent one stands) leaves it on.
 */
export function entitlementAfter(existing: EntitlementRow | undefined, event: EntitlementFacts, active: boolean): { active: boolean, expiresAt: string | null } | undefined {
  const expiresAt = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null
  const held = existing?.active ? existing : undefined
  const heldUntil = held?.expiresAt ? Date.parse(held.expiresAt) : held ? Number.POSITIVE_INFINITY : undefined
  const until = expiresAt ? Date.parse(expiresAt) : Number.POSITIVE_INFINITY

  if (active) {
    if (heldUntil !== undefined && heldUntil > until)
      return { active: true, expiresAt: held!.expiresAt ?? null }
    return { active: true, expiresAt }
  }

  if (held) {
    const permanentFromAnother = !held.expiresAt && held.productId && event.product_id && held.productId !== event.product_id
    const renewedSince = held.expiresAt && expiresAt && Date.parse(held.expiresAt) > until
    if (permanentFromAnother || renewedSince)
      return undefined
  }
  return { active: false, expiresAt }
}
