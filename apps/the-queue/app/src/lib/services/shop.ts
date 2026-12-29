import type { Bought, Offer } from '@ld/native/unlock'
import { createUnlock } from '@ld/native/unlock'
import { isTestBuild } from '@/lib/build'
import { game } from '@/lib/game/game'
import { count } from './counts'

/**
 * The one purchase: everything past the coast. In RevenueCat it's an entitlement called `the_rest`. Test builds have a
 * pretend shop, which charges nothing and says yes; a release with one fails to build (`shopKeys` in vite.config.ts).
 *
 * The store is only spoken to when somebody opens the purchase, presses Restore or is waiting for a yes, so until then
 * it's true that nothing leaves the phone.
 */
const shop = createUnlock({
  entitlement: 'the_rest',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isTestBuild ? { price: '£2.99' } : false,
  isUnlocked: () => game.getView().save.paid,
  onUnlocked: () => game.setPaid(),
})
export const { useOffer, restore, checkWhatIsOwned } = shop

/** Set while somebody else has to say yes to it, such as a parent. */
const WAITING = 'the-queue-waiting-for-a-yes'

function countPurchase() {
  count({ name: 'unlock_bought', minutes: game.minutesPlayed() })
}

export async function buy(offer: Offer): Promise<Bought> {
  const outcome = await shop.buy(offer)
  if (outcome === 'bought')
    countPurchase()
  if (outcome === 'pending')
    localStorage.setItem(WAITING, 'yes')
  return outcome
}

/** Asks whether they've said yes yet, if anybody's waiting for one. */
export async function checkForAYes() {
  if (localStorage.getItem(WAITING) === null)
    return
  await checkWhatIsOwned()
  if (!game.getView().save.paid)
    return
  localStorage.removeItem(WAITING)
  countPurchase()
}
