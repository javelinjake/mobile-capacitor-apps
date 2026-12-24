import { createUnlock } from '@ld/native/unlock'
import { isMockBuild } from '@/lib/build'
import { game } from '@/lib/save/game'

/**
 * The one purchase: forty more beaches, every past daily beach, and no adverts. In RevenueCat it is an entitlement
 * called `forty_more`. Outside a live build the shop is a pretend one, which charges nothing and says yes.
 */
export const { shopMode, useOffer, buy, restore, checkWhatIsOwned } = createUnlock({
  entitlement: 'forty_more',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { price: '£3.99' } : false,
  isUnlocked: () => game.getView().save.unlocked,
  onUnlocked: () => game.change(save => save.unlocked ? save : { ...save, unlocked: true }),
})
