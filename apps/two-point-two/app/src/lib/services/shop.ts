import { createUnlock } from '@ld/native/unlock'
import { isMockBuild } from '@/lib/build'
import { game } from '@/lib/save/game'

/**
 * The one purchase: no adverts, four more cars and every daily stop that was missed. In RevenueCat it is an entitlement
 * called `clear_pit_lane`. Outside a live build the shop is a pretend one, which charges nothing and says yes.
 */
export const { shopMode, useOffer, buy, restore, checkWhatIsOwned } = createUnlock({
  entitlement: 'clear_pit_lane',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { price: '£1.99' } : false,
  isUnlocked: () => game.getView().save.unlocked,
  onUnlocked: () => game.change(save => save.unlocked ? save : { ...save, unlocked: true }),
})
