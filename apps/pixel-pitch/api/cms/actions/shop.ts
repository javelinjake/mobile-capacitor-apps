import type { PurchaseEventContext, PurchaseOutcome } from '@ld/backend'
import type { LookKind, PurchaseGrant } from '@ld/pixel-pitch-core'
import { defineAction, serverActionContext } from '@ld/backend'
import { buyBenchSlots, buyKit, buyLook, changeIdentity, chooseSigning, isPurchaseGrant, LOOK_KINDS, payPurchase, refillEnergy, refundPurchase, retryWarmup, wearLook } from '@ld/pixel-pitch-core'
import { APIError } from 'payload'
import { findClub, flowContext, identityOf, mutateClub } from '../game/mutate-club'

// What gems buy, and the grant for what money buys. Money never reaches these actions: a store purchase is paid
// through the RevenueCat webhook (`grantPurchase` below), after the store has taken the money. Gems never buy a
// random pack.

const limits = { rateLimit: { limit: 30, windowMs: 60_000 } }

export const refillEnergyAction = defineAction({
  path: '/game/shop/energy',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => refillEnergy(flowContext(input))) }),
})

export const benchSlotsAction = defineAction({
  path: '/game/shop/bench',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => buyBenchSlots(flowContext(input))) }),
})

export const retryWarmupAction = defineAction({
  path: '/game/shop/warmup',
  ...limits,
  handler: async ctx => ({ body: await mutateClub(ctx, input => retryWarmup(flowContext(input))) }),
})

export const buyKitAction = defineAction({
  path: '/game/shop/kit',
  ...limits,
  handler: async (ctx) => {
    const kitId = ctx.body.kitId
    if (typeof kitId !== 'string')
      throw new APIError('Send kitId.', 400)
    return {
      body: await mutateClub(ctx, (input) => {
        const result = buyKit(flowContext(input), kitId, identityOf(input.club))
        return { ...result, identity: result.extra!.identity }
      }),
    }
  },
})

/** Changes the kit and/or crest. */
export const identityAction = defineAction({
  path: '/game/identity',
  ...limits,
  handler: async (ctx) => {
    const { kitId, crest } = ctx.body
    if ((kitId !== undefined && typeof kitId !== 'string') || (crest !== undefined && typeof crest !== 'number') || (kitId === undefined && crest === undefined))
      throw new APIError('Send kitId and/or crest.', 400)
    return {
      body: await mutateClub(ctx, (input) => {
        const result = changeIdentity(flowContext(input), { kitId, crest }, identityOf(input.club))
        return { ...result, identity: result.extra!.identity }
      }),
    }
  },
})

/** Uses a Star Signing on one of the three offered players. */
export const chooseSigningAction = defineAction({
  path: '/game/signing',
  ...limits,
  handler: async (ctx) => {
    const playerId = ctx.body.playerId
    if (typeof playerId !== 'string')
      throw new APIError('Send playerId.', 400)
    return { body: await mutateClub(ctx, input => chooseSigning(flowContext(input), playerId)) }
  },
})

/** Buys a look with coins (a pitch pattern, a banner, a crest frame), worn at once. Body: `{ lookId }`. */
export const buyLookAction = defineAction({
  path: '/game/look/buy',
  ...limits,
  handler: async (ctx) => {
    const lookId = ctx.body.lookId
    if (typeof lookId !== 'string' || lookId.length > 40)
      throw new APIError('Send lookId.', 400)
    return { body: await mutateClub(ctx, input => buyLook(flowContext(input), lookId)) }
  },
})

/** Wears a look the club owns, or takes off the one of that kind. Body: `{ kind, lookId }` (lookId null to take off). */
export const wearLookAction = defineAction({
  path: '/game/look/wear',
  ...limits,
  handler: async (ctx) => {
    const { kind, lookId } = ctx.body as { kind?: unknown, lookId?: unknown }
    if (typeof kind !== 'string' || !(LOOK_KINDS as readonly string[]).includes(kind))
      throw new APIError('Send kind: pitch, banner or frame.', 400)
    if (lookId !== null && typeof lookId !== 'string')
      throw new APIError('Send lookId, or null to take it off.', 400)
    return { body: await mutateClub(ctx, input => wearLook(flowContext(input), kind as LookKind, lookId as string | null)) }
  },
})

export const shopActions = [refillEnergyAction, benchSlotsAction, retryWarmupAction, buyKitAction, identityAction, chooseSigningAction, buyLookAction, wearLookAction]

/**
 * The RevenueCat webhook's hook: pays a store purchase into the buyer's club, or takes a refunded one back. It runs
 * once per event, inside the webhook's transaction, so a retried event is never paid twice and a failure pays nothing.
 * It answers with what it paid (kept with the event, so a refund undoes exactly that), or why it paid nothing: a buyer
 * with no club, or a product the rules do not know. Those are recorded, not thrown: failing would only make
 * RevenueCat retry something that cannot succeed.
 */
export async function grantPurchase({ payload, req, user, event, kind, granted }: PurchaseEventContext): Promise<PurchaseOutcome | void> {
  if (kind === 'other' || !event.product_id)
    return { result: 'ignored' }
  const productId = event.product_id
  const ctx = serverActionContext({ payload, req, user: { ...user, collection: 'users' } })
  if (!await findClub(ctx)) {
    payload.logger.warn({ msg: 'Purchase event for a user with no club', eventId: event.id, productId, kind })
    return { result: 'no-club' }
  }
  if (kind === 'refund') {
    if (!isPurchaseGrant(granted)) {
      payload.logger.warn({ msg: 'Refund of a purchase with no record of what it paid', eventId: event.id, productId })
      return { result: 'not-purchased' }
    }
    await mutateClub(ctx, input => refundPurchase(flowContext(input), granted))
    return { result: 'refunded' }
  }
  let grant: PurchaseGrant | null = null
  await mutateClub(ctx, (input) => {
    const paid = payPurchase(flowContext(input), productId)
    if (!paid) {
      payload.logger.warn({ msg: 'Purchase of an unknown product', eventId: event.id, productId })
      return { state: input.state }
    }
    grant = paid.grant
    return paid
  })
  return grant ? { granted: grant } : { result: 'unknown-product' }
}
