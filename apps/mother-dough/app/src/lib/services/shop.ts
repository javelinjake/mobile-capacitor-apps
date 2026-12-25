import { buyJars } from '@ld/mother-dough-core'
import { createUnlock } from '@ld/native/unlock'
import { isMockBuild } from '@/lib/build'
import { game, readSave } from '@/lib/save/game'

/**
 * The one purchase: eleven jars and cloths. In RevenueCat it is an entitlement called `jars`. Outside a live build the
 * shop is a pretend one, which charges nothing and says yes.
 */
export const { shopMode, useOffer, buy, restore, checkWhatIsOwned } = createUnlock({
  entitlement: 'jars',
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { price: '£2.99' } : false,
  isUnlocked: () => readSave().ownsJars,
  onUnlocked: () => game.change(buyJars),
})
