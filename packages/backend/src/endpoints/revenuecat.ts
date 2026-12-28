import type { Endpoint, Payload, PayloadRequest, TypedUser } from 'payload'
import type { PurchaseRecord } from '../purchases/ledger'
import type { TransferEvent } from '../purchases/transfer'
import { isPayloadId, toPayloadId } from '../loose'
import { upsertEntitlement } from '../purchases/entitlements'
import { decidePurchase, isRefund, sameTransaction, transactionKey, transactionState } from '../purchases/ledger'
import { parseTransfer, transferPurchases } from '../purchases/transfer'
import { bearerValue, secretMatches } from '../secret'
import { lockName, withTransaction } from '../transactions'

export interface RevenueCatEvent {
  id: string
  type: string
  app_user_id: string
  product_id?: string
  entitlement_ids?: string[] | null
  entitlement_id?: string | null
  expiration_at_ms?: number | null
  store?: string
  transaction_id?: string | null
  /** `PRODUCTION`, or `SANDBOX` for test purchases (TestFlight, Play licence testers, App Review). */
  environment?: string
  /** On a CANCELLATION: `CUSTOMER_SUPPORT` is a refund (for one-off purchases too). */
  cancel_reason?: string | null
  [key: string]: unknown
}

/**
 * What an event means for the app's own grants. `purchase`: the store was paid (or a refund was reversed). `refund`:
 * the store gave the money back, and `granted` is what the app recorded paying for it. `other`: anything else.
 */
export type PurchaseKind = 'purchase' | 'refund' | 'other'

export interface PurchaseEventContext {
  payload: Payload
  /** Pass to every Local API call so the app's grants share the webhook's transaction. */
  req: PayloadRequest
  user: TypedUser
  event: RevenueCatEvent
  entitlements: string[]
  kind: PurchaseKind
  /** For a refund: what the app said it granted for the purchase being refunded. */
  granted?: unknown
}

/**
 * What the app's hook did, to keep with the event: `granted` is stored so a later refund can undo exactly that, and
 * `result` says why nothing was paid when that is so (`no-club`, `unknown-product`). Returning nothing means applied.
 */
export interface PurchaseOutcome {
  result?: string
  granted?: unknown
}

export interface PurchaseOptions {
  /** `REVENUECAT_WEBHOOK_SECRET`. Set the same value as the webhook's Authorization header in RevenueCat. */
  secret: string | undefined
  /** App-specific grants, e.g. credit gems for a consumable. Runs once per event, inside the transaction. */
  onEvent?: (context: PurchaseEventContext) => Promise<PurchaseOutcome | void> | PurchaseOutcome | void
  /**
   * `REVENUECAT_SANDBOX`. `pay` (the default) pays test purchases as real ones, labelled `SANDBOX`: Apple's reviewers
   * buy with sandbox accounts against the production api on every submission, and a purchase that does not arrive is a
   * rejection. Only invited testers can make one. `refuse` records them and pays nothing.
   */
  sandbox?: 'pay' | 'refuse'
}

const GRANTING = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'NON_RENEWING_PURCHASE'])
const REVOKING = new Set(['EXPIRATION'])

export { isRefund }

const eventIn = (body: unknown) => (body as { event?: unknown } | null)?.event as Partial<RevenueCatEvent> | undefined

function parseEvent(event: Partial<RevenueCatEvent> | undefined): RevenueCatEvent | undefined {
  if (!event || typeof event.id !== 'string' || typeof event.type !== 'string' || typeof event.app_user_id !== 'string')
    return undefined
  return event as RevenueCatEvent
}

/** The RevenueCat app user id is the Payload user id as a string. RevenueCat's anonymous ids are not users. */
function userIdFrom(payload: Payload, appUserId: string) {
  return !appUserId.startsWith('$RCAnonymousID') && isPayloadId(payload, appUserId) ? toPayloadId(payload, appUserId) : undefined
}

/**
 * The user an app user id names, or `undefined` when there is none. Only a missing user counts as none
 * (`disableErrors` answers null for that alone): any other database error fails the webhook with a 5xx, so
 * RevenueCat delivers it again rather than the event being recorded as `ignored`.
 */
async function findUser(payload: Payload, req: PayloadRequest, appUserId: string) {
  const id = userIdFrom(payload, appUserId)
  return id === undefined
    ? undefined
    : (await payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, disableErrors: true, req })) ?? undefined
}

async function seenEvent(payload: Payload, eventId: string, req?: PayloadRequest) {
  return (await payload.count({ collection: 'purchase-events', where: { eventId: { equals: eventId } }, overrideAccess: true, ...(req ? { req } : {}) })).totalDocs > 0
}

/**
 * `POST /api/purchases/revenuecat`. Authenticated by a shared secret and atomic: the event record, the entitlement
 * changes and the app's own grants commit together or not at all, so RevenueCat's retries after a failure are safe.
 *
 * Each event id is applied once, and each store transaction is paid once: everything about one transaction is read
 * and written under a lock on it, so two different events for the same purchase (delivered together, or one after
 * the other) cannot both pay. A refund takes back exactly what was paid, from whoever holds the purchase now, and only
 * when the event speaks for that user. A sandbox event the policy refuses changes nothing at all.
 */
export function createRevenueCatEndpoint(options: PurchaseOptions): Endpoint {
  return {
    path: '/purchases/revenuecat',
    method: 'post',
    handler: async (req) => {
      if (!options.secret)
        return Response.json({ errors: [{ message: 'Purchases are not configured.' }] }, { status: 503 })
      if (!secretMatches(bearerValue(req.headers.get('authorization')), options.secret))
        return Response.json({ errors: [{ message: 'Unauthorized.' }] }, { status: 401 })

      const body = eventIn(await req.json!().catch(() => undefined))
      const transfer = body && parseTransfer(body)
      const event = transfer ?? parseEvent(body)
      if (!event)
        return Response.json({ errors: [{ message: 'Unrecognised event.' }] }, { status: 400 })

      const payload = req.payload
      if (await seenEvent(payload, event.id))
        return Response.json({ ok: true, duplicate: true })

      const outcome = await withTransaction(req, () => transfer ? applyTransfer(payload, req, transfer, options) : applyEvent(payload, req, event as RevenueCatEvent, options))
      return Response.json(outcome === 'duplicate' ? { ok: true, duplicate: true } : { ok: true, result: outcome })
    },
  }
}

/** Everything one event does, inside the webhook's transaction. Answers the result recorded, or `duplicate`. */
async function applyEvent(payload: Payload, req: PayloadRequest, event: RevenueCatEvent, options: PurchaseOptions): Promise<string> {
  // The same event delivered twice at once: the second waits here, then sees the first's record.
  await lockName(req, `purchase-event:${event.id}`)
  if (await seenEvent(payload, event.id, req))
    return 'duplicate'
  // Every event for this transaction, one after another, each reading what the one before wrote.
  await lockName(req, `purchase-transaction:${transactionKey(event)}`)

  const entitlements = event.entitlement_ids?.length ? event.entitlement_ids : event.entitlement_id ? [event.entitlement_id] : []
  const transactionId = typeof event.transaction_id === 'string' && event.transaction_id ? event.transaction_id : null
  let result: string
  let granted: unknown

  if (event.environment === 'SANDBOX' && options.sandbox === 'refuse') {
    // Refused before anything is touched: no entitlement, balance or grant changes for a test purchase.
    result = 'sandbox-refused'
  }
  else {
    const history = transactionId
      ? ((await payload.find({ collection: 'purchase-events', where: { transactionId: { equals: transactionId } }, sort: ['-createdAt', '-id'], limit: 100, depth: 0, overrideAccess: true, req })).docs as unknown as PurchaseRecord[])
          .filter(record => sameTransaction(record, event))
      : []
    const decision = decidePurchase(event, transactionState(history))
    if (decision.kind === 'none') {
      result = decision.result
    }
    else {
      // Entitlements and grants for one user, one event at a time, so two transactions never race on their rows.
      const owners = [...new Set([event.app_user_id, decision.owner])].sort()
      for (const owner of owners)
        await lockName(req, `purchase-user:${owner}`)
      const eventUser = await findUser(payload, req, event.app_user_id)
      const user = decision.owner === event.app_user_id ? eventUser : await findUser(payload, req, decision.owner)

      const active = GRANTING.has(event.type) ? true : REVOKING.has(event.type) ? false : undefined
      if (eventUser && active !== undefined) {
        for (const entitlement of entitlements)
          await upsertEntitlement(payload, req, eventUser.id, entitlement, event, active)
      }

      if (!user) {
        result = 'ignored'
      }
      else {
        const kind: PurchaseKind = decision.kind
        const outcome = await options.onEvent?.({ payload, req, user: user as TypedUser, event, entitlements, kind, ...(decision.kind === 'refund' ? { granted: decision.granted } : {}) })
        granted = outcome?.granted
        result = outcome?.result ?? (kind === 'refund' ? 'refunded' : 'applied')
      }
    }
  }

  await payload.create({
    collection: 'purchase-events',
    overrideAccess: true,
    req,
    data: { eventId: event.id, type: event.type, appUserId: event.app_user_id, transactionId, environment: event.environment ?? null, result, granted: (granted ?? null) as never, payload: event as Record<string, unknown> },
  })
  return result
}

/** Restoring as somebody else. Nothing new was paid, so the app's own grants (`onEvent`) are not run. */
async function applyTransfer(payload: Payload, req: PayloadRequest, event: TransferEvent, options: PurchaseOptions): Promise<string> {
  await lockName(req, `purchase-event:${event.id}`)
  if (await seenEvent(payload, event.id, req))
    return 'duplicate'

  let result = 'ignored'
  let owner = event.transferred_to[0]!
  if (event.environment === 'SANDBOX' && options.sandbox === 'refuse') {
    result = 'sandbox-refused'
  }
  else {
    for (const id of [...new Set([...event.transferred_from, ...event.transferred_to])].sort())
      await lockName(req, `purchase-user:${id}`)
    for (const id of event.transferred_to) {
      const user = await findUser(payload, req, id)
      if (!user)
        continue
      owner = id
      for (const from of event.transferred_from.filter(other => other !== id))
        await transferPurchases(payload, req, { appUserId: from, userId: (await findUser(payload, req, from))?.id }, user.id)
      result = 'transferred'
      break
    }
  }
  await payload.create({
    collection: 'purchase-events',
    overrideAccess: true,
    req,
    data: { eventId: event.id, type: event.type, appUserId: owner, environment: event.environment ?? null, result, payload: event as Record<string, unknown> },
  })
  return result
}
