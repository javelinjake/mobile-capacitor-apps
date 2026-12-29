import { unlock } from '@ld/flea-market-core'
import { createUnlock } from '@ld/native/unlock'
import { isMockBuild } from '@/lib/build'
import { game } from '@/lib/save/game'

/**
 * The one purchase: the last eight jobs, the pictures, four more people, and the Sunday fair every week. In RevenueCat it
 * is an entitlement called `whole_game`. Outside a live build the shop is a pretend one, which charges nothing and says yes.
 */
export const { shopMode, useOffer, buy, restore, checkWhatIsOwned } = createUnlock({
  entitlement: 'whole_game',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { price: '£4.99' } : false,
  isUnlocked: () => game.getView().save.unlocked,
  onUnlocked: () => game.change(unlock),
})
