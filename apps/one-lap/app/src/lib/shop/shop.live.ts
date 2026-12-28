import type { Shop } from './shop.types'
import { getPlatform, isNativePlatform } from '@ld/native'
import { configurePurchases, identifyPurchaser, loadPurchaseOptions, purchase, restorePurchases } from '@ld/native/purchases'
import { productOf } from '@ld/one-lap-core'

/** RevenueCat's public keys, one for each store. */
const key = getPlatform() === 'ios' ? import.meta.env.VITE_REVENUECAT_IOS_KEY : import.meta.env.VITE_REVENUECAT_ANDROID_KEY
let configured: Promise<unknown> | null = null

async function optionFor(seasonId: string) {
  await configured
  return (await loadPurchaseOptions()).find(option => option.productId === productOf({ id: seasonId }))
}

export const liveShop: Shop = {
  isOpen: isNativePlatform() && Boolean(key),
  async start(userId) {
    if (!liveShop.isOpen)
      return
    if (configured)
      await configured.then(() => identifyPurchaser(userId))
    else
      await (configured = configurePurchases(key!, userId))
  },
  priceOf: async seasonId => (await optionFor(seasonId))?.price ?? null,
  async buy(seasonId) {
    const option = await optionFor(seasonId)
    if (!option)
      throw new Error('The store does not have this season')
    return purchase(option.id)
  },
  async restore() {
    await configured
    return restorePurchases()
  },
}
