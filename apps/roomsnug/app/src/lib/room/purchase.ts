import type { Offer } from '@ld/roomsnug-content/offers'
import { sendToRoom } from './client'

/** A pretend purchase, understood only by the practice room. */
const MOCK_PURCHASE = 'mock-purchase:'

export type PurchaseResult = 'claimed' | 'not-open'

/**
 * Buys an offer and asks the room to unlock it. The practice room pretends: nothing is charged and the pack opens at
 * once. Real payments (Stripe on the web, the app stores through RevenueCat in the apps) are not built yet, so a live
 * build says so and unlocks nothing.
 */
export async function buyOffer(offer: Offer): Promise<PurchaseResult> {
  if (import.meta.env.VITE_DATA_MODE === 'live')
    return 'not-open'
  sendToRoom({ t: 'unlock.claim', buyerSession: `${MOCK_PURCHASE}${offer.id}` })
  return 'claimed'
}

export async function restorePurchases(): Promise<PurchaseResult> {
  return 'not-open'
}
