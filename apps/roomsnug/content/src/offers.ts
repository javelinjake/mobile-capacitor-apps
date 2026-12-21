import * as v from 'valibot'
import file from '../offers.json' with { type: 'json' }

/**
 * What is for sale. Every offer is data: no price or product is written into a component. In the native apps the price
 * shown comes from the store, never from `priceLabel`.
 */

const isoDate = v.pipe(v.string(), v.isoDate())

export const offerSchema = v.object({
  id: v.string(),
  title: v.pipe(v.string(), v.minLength(1)),
  subtitle: v.string(),
  priceLabel: v.string(),
  /** What is in it, one line each, shown on the unlock sheet. */
  includes: v.pipe(v.array(v.pipe(v.string(), v.minLength(1), v.maxLength(60))), v.minLength(1)),
  /** The packs it unlocks, or every paid pack. */
  packs: v.union([v.literal('all'), v.array(v.string())]),
  storeProductIds: v.object({ stripe: v.string(), ios: v.string(), android: v.string() }),
  /** First day on sale. */
  start: v.optional(isoDate),
  /** Last day it is on sale, and the day what it unlocked stops. Left out for something kept for good. */
  expires: v.optional(isoDate),
})

export type Offer = v.InferOutput<typeof offerSchema>

export const offers: Offer[] = v.parse(v.object({ offers: v.array(offerSchema) }), file).offers

/** The offers on sale that day which unlock this pack, the theme's featured ones first. */
export function offersFor(packId: string, now: number, featured: string[] = []): Offer[] {
  const day = new Date(now).toISOString().slice(0, 10)
  return offers
    .filter(offer => (offer.packs === 'all' || offer.packs.includes(packId)) && (!offer.start || offer.start <= day) && (!offer.expires || day <= offer.expires))
    .sort((a, b) => Number(featured.includes(b.id)) - Number(featured.includes(a.id)))
}

/** The cheapest way in, for the price shown beside a locked pack. */
export function fromPrice(packId: string, now: number): string | null {
  const found = offers.find(offer => Array.isArray(offer.packs) && offer.packs.includes(packId)) ?? offersFor(packId, now)[0]
  return found?.priceLabel ?? null
}
