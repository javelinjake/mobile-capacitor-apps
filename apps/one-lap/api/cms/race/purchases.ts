import type { PurchaseOptions } from '@ld/backend'
import { COLOURS, firstColour } from '@ld/one-lap-core'
import { seasonsOf } from './racers'
import { server } from './shared'

/**
 * A season is one payment that never ends, so nothing else turns it off when the money goes back: the store only says
 * it was refunded. A reversed refund turns it on again. Somebody left with no season goes back to a free colour.
 */
export const seasonPaidOrRefunded: PurchaseOptions['onEvent'] = async ({ payload, req, user, kind, entitlements }) => {
  if (kind === 'other' || entitlements.length === 0)
    return
  const owner = Number(user.id)
  const held = await payload.find({ collection: 'entitlements', where: { and: [{ owner: { equals: owner } }, { entitlement: { in: entitlements } }] }, limit: 100, ...server, req })
  for (const { id } of held.docs)
    await payload.update({ collection: 'entitlements', id, data: { active: kind === 'purchase' }, ...server, req })

  if (kind === 'refund' && (await seasonsOf({ payload, req }, [owner])).get(owner)!.length === 0) {
    const racer = (await payload.find({ collection: 'racers', where: { owner: { equals: owner } }, limit: 1, ...server, req })).docs[0]
    if (racer && COLOURS.find(colour => colour.id === racer.colour)?.needsSeason)
      await payload.update({ collection: 'racers', id: racer.id, data: { colour: firstColour(owner) }, ...server, req })
  }
}
