import type { ProductId, Save } from '@ld/thatll-do-core'
import { createShop } from '@ld/native/shop'
import { PRODUCTS } from '@ld/thatll-do-core'
import { useEffect, useState } from 'react'
import { isMockBuild } from '@/lib/build'
import { game } from '@/lib/save/game'

/**
 * Four things, once each: No ads, and three dogs' coats. In RevenueCat each is an entitlement, and a package in the
 * current offering, called by its id here. Outside a live build the shop is a pretend one, which charges nothing.
 */
export const { shopMode, findPrices, buy, restore, checkWhatIsOwned } = createShop<ProductId>({
  products: PRODUCTS,
  keys: { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY },
  pretend: isMockBuild ? { prices: { no_ads: '£2.99', mist: '£1.99', biscuit: '£1.99', mop: '£1.99' } } : false,
  owned: () => game.getView().save.owned,
  onOwned: products => game.change(save => nowOwns(save, products)),
})

/** Adds what the shop says is theirs. The same save if there is nothing new in it. */
export function nowOwns(save: Save, products: readonly ProductId[]): Save {
  const owned = PRODUCTS.filter(product => save.owned.includes(product) || products.includes(product))
  return owned.length === save.owned.length ? save : { ...save, owned }
}

export type ShopPrices = Awaited<ReturnType<typeof findPrices>>

/** What everything costs. Undefined while the shop is being asked, and null when it is not answering. */
export function usePrices(): ShopPrices | undefined {
  const [prices, setPrices] = useState<ShopPrices>()
  useEffect(() => {
    let isHere = true
    void findPrices().then(found => isHere && setPrices(found))
    return () => {
      isHere = false
    }
  }, [])
  return prices
}
