import type { Payload, PayloadRequest } from 'payload'
import { createLocalReq } from 'payload'
import { ownedCollectionSlugs } from '../collections/owned'
import { findAll } from '../find-all'
import { assertBulk, asSlug, toPayloadId } from '../loose'
import { recordCarried, standingPurchases } from '../purchases/standing'
import { withTransaction } from '../transactions'

type Id = string | number

/**
 * What happens to a guest's data when the guest signs in to a real account. `move` gives it all to the account (the
 * default: a guest who creates an account keeps their progress). `discard` deletes it and keeps the account as it
 * was: for an app where an account holds one thing (a game save) and signing in should bring back that thing, not mix
 * two of them.
 */
export type GuestLinkOutcome = 'move' | 'discard'

/**
 * Decides the outcome for one link. `guestId` and `accountId` are Payload ids. `req` carries the link's transaction:
 * pass it to every Local API call, so whatever the policy writes (paying a guest's purchases into the account, say)
 * commits with the rest of the link or not at all.
 */
export type GuestLinkPolicy = (input: { payload: Payload, guestId: Id, accountId: Id, req?: PayloadRequest }) => Promise<GuestLinkOutcome> | GuestLinkOutcome

/**
 * Runs just before everything a user owns is deleted: they deleted their account, or they were a guest whose data is
 * discarded on sign-in. For an app's own leave rules, such as handing a group's admin role on or closing an empty
 * group. `req` is present inside the account deletion's transaction; pass it to every Local API call. `ownerId` is a
 * Payload id.
 */
export type OwnerLeavingHook = (input: { payload: Payload, req?: PayloadRequest, ownerId: Id, reason: 'account-deleted' | 'guest-discarded' }) => Promise<void>

/** The app's leave hook, from the config (`createAppBackend({ onOwnerLeaving })`). */
export function ownerLeavingHook(payload: Payload): OwnerLeavingHook | undefined {
  return (payload.config.custom as { onOwnerLeaving?: OwnerLeavingHook } | undefined)?.onOwnerLeaving
}

/**
 * Moves everything one user owns to another. Used when a guest account is linked to an email, Apple or Google
 * sign-in and Better Auth merges the guest into the real account, so progress survives.
 * Returns how many documents moved per collection.
 */
export async function reassignOwner(payload: Payload, fromId: Id, toId: Id, req?: PayloadRequest) {
  const moved: Record<string, number> = {}
  // Better Auth passes string ids. Payload's are numbers on Postgres.
  const from = toPayloadId(payload, fromId)
  const to = toPayloadId(payload, toId)

  for (const slug of ownedCollectionSlugs(payload.config.collections)) {
    const result = await payload.update({
      collection: asSlug(slug),
      overrideAccess: true,
      depth: 0,
      where: { owner: { equals: from } },
      data: { owner: to } as never,
      ...(req ? { req } : {}),
    })
    // A one-per-owner unique index (a profile, a save) refuses the move when the account has its own already.
    // Give the app a `guestLink` policy that discards in that case.
    assertBulk(result, `Moving ${slug} to the account`)
    moved[slug] = result.docs.length
  }

  return moved
}

/** Deletes everything a user owns in the owned collections. Returns how many documents went per collection. */
export async function discardOwned(payload: Payload, ownerId: Id, req?: PayloadRequest) {
  const removed: Record<string, number> = {}
  const owner = toPayloadId(payload, ownerId)
  for (const slug of ownedCollectionSlugs(payload.config.collections)) {
    const result = await payload.delete({
      collection: asSlug(slug),
      overrideAccess: true,
      depth: 0,
      where: { owner: { equals: owner } },
      ...(req ? { req } : {}),
    })
    assertBulk(result, `Discarding ${slug}`)
    removed[slug] = result.docs.length
  }
  return removed
}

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

/**
 * What the server writes for a user outside the owned collections. It must leave the guest as well: its owner columns
 * cannot be empty, so while any of it is left Better Auth cannot delete the guest after the link, and the guest stays
 * behind with a session that still works.
 *
 * Idempotency keys (stored responses, for a retried request) go with the data: moved with it, or deleted with it. A
 * key the account already has for the same route keeps the account's (keys are random, so this is a retried request
 * from before the link, whose answer the account already holds), and the guest's copy is dropped. A request still in
 * flight keeps its key's row and finishes on whichever owner it ends up with.
 *
 * Entitlements are what the person paid for, kept either way: one per name on the account, the stronger of the two
 * (`strongerEntitlement`). Purchases the guest still holds are recorded as the account's (`recordCarried`), so a
 * refund later takes back from the account and a retried link carries nothing twice.
 */
export async function carryServerOwned(payload: Payload, fromId: Id, toId: Id, outcome: GuestLinkOutcome, req?: PayloadRequest, now = Date.now()) {
  const from = toPayloadId(payload, fromId)
  const to = toPayloadId(payload, toId)
  const inTx = req ? { req } : {}
  const guestOnly = { owner: { equals: from } }

  if (outcome === 'move') {
    const keys = await findAll(payload, { collection: 'idempotency-keys', where: guestOnly, depth: 0, overrideAccess: true, ...inTx })
    const clashing: Array<string | number> = []
    for (const row of keys) {
      const held = await payload.count({ collection: 'idempotency-keys', where: { and: [{ owner: { equals: to } }, { route: { equals: row.route } }, { key: { equals: row.key } }] }, overrideAccess: true, ...inTx })
      if (held.totalDocs > 0)
        clashing.push(row.id)
    }
    if (clashing.length > 0)
      assertBulk(await payload.delete({ collection: 'idempotency-keys', where: { id: { in: clashing } }, overrideAccess: true, depth: 0, ...inTx }), 'Dropping the guest\'s keys the account already has')
    assertBulk(await payload.update({ collection: 'idempotency-keys', where: guestOnly, data: { owner: to } as never, overrideAccess: true, depth: 0, ...inTx }), 'Moving the guest\'s idempotency keys')
  }
  else {
    assertBulk(await payload.delete({ collection: 'idempotency-keys', where: guestOnly, overrideAccess: true, depth: 0, ...inTx }), 'Deleting the guest\'s idempotency keys')
  }

  const entitlements = await findAll(payload, { collection: 'entitlements', where: guestOnly, depth: 0, overrideAccess: true, ...inTx })
  for (const entitlement of entitlements) {
    const held = await payload.find({
      collection: 'entitlements',
      where: { and: [{ owner: { equals: to } }, { entitlement: { equals: entitlement.entitlement } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      ...inTx,
    })
    const kept = held.docs[0]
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

  for (const purchase of await standingPurchases(payload, from, req))
    await recordCarried(payload, req, purchase, from, to)
}

/**
 * Runs when Better Auth links a guest to an account: asks the app's policy, then moves or discards. All of it is one
 * transaction, the policy's own writes included: a failure part way (a one-per-owner row the account already has, a
 * database error) leaves the guest and the account exactly as they were, and the link can simply be tried again.
 */
export async function linkGuest(payload: Payload, guestId: Id, accountId: Id, policy?: GuestLinkPolicy) {
  const req = await createLocalReq({}, payload)
  const guest = toPayloadId(payload, guestId)
  const account = toPayloadId(payload, accountId)
  return withTransaction(req, async () => {
    const outcome = policy ? await policy({ payload, guestId: guest, accountId: account, req }) : 'move'
    if (outcome === 'discard')
      await ownerLeavingHook(payload)?.({ payload, req, ownerId: guest, reason: 'guest-discarded' })
    const documents = outcome === 'discard' ? await discardOwned(payload, guestId, req) : await reassignOwner(payload, guestId, accountId, req)
    await carryServerOwned(payload, guestId, accountId, outcome, req)
    return { outcome, documents }
  })
}
