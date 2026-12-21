import type { ActionContext, GuestLinkPolicy } from '@ld/backend'
import type { Payload, PayloadRequest } from 'payload'
import { recordCarried, serverActionContext, standingPurchases } from '@ld/backend'
import { carryPurchase, isPurchaseGrant } from '@ld/pixel-pitch-core'
import { findClub, flowContext, mutateClub } from './mutate-club'

/**
 * One club per account. When a guest signs in to an account that already has a club, the account's club is the one
 * they get: the guest's club, cards and history on this device are deleted rather than mixed in (a second club would
 * break the one-per-owner rule, and the guest's cards would land in the account's squad). What the guest paid real
 * money for is not lost with it: each purchase still standing (paid and not refunded) is given to the account's club
 * first (`carryPurchases`). A guest who signs in to an account with no club yet (a new account) keeps everything.
 *
 * It runs inside the link's transaction (`req`), so the payment into the account's club, the record that the purchase
 * is now the account's, and the deletion of the guest's club commit together. A link retried after a failure finds
 * the purchases still the guest's and carries them once; one retried after success finds none left to carry.
 */
export const keepAccountClub: GuestLinkPolicy = async ({ payload, guestId, accountId, req }) => {
  const existing = await payload.count({ collection: 'clubs', where: { owner: { equals: accountId } }, overrideAccess: true, ...(req ? { req } : {}) })
  if (existing.totalDocs === 0)
    return 'move'
  await carryPurchases(payload, guestId, accountId, req)
  return 'discard'
}

/** Pays the guest's standing purchases into the account's club, in one save, before the guest's club is deleted. */
async function carryPurchases(payload: Payload, guestId: string | number, accountId: string | number, req: PayloadRequest | undefined) {
  const standing = (await standingPurchases(payload, guestId, req)).filter(purchase => isPurchaseGrant(purchase.granted))
  if (standing.length === 0 || !req)
    return
  const user = await payload.findByID({ collection: 'users', id: accountId, depth: 0, overrideAccess: true, req })
  const ctx = serverActionContext({ payload, req, user: { ...user, collection: 'users' } as ActionContext['user'] })
  if (!await findClub(ctx))
    return
  await mutateClub(ctx, (input) => {
    let state = input.state
    const ledger = []
    for (const { granted } of standing) {
      const carried = carryPurchase({ ...flowContext(input), state }, granted as Parameters<typeof carryPurchase>[1])
      state = carried.state
      ledger.push(...(carried.ledger ?? []))
    }
    return { state, ledger }
  })
  for (const purchase of standing)
    await recordCarried(payload, req, purchase, guestId, accountId)
  payload.logger.info({ msg: 'Carried a guest\'s purchases into the account\'s club', guestId, accountId, purchases: standing.length })
}
