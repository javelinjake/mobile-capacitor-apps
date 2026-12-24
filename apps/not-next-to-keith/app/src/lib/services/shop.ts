import { getPlatform, isNativePlatform } from '@ld/native'
import { useEffect, useState } from 'react'
import { isMockBuild } from '../build'
import { game } from '../save/game'

/**
 * The one purchase: no ads, unlimited hints, the whole archive and every missed daily. Bought and restored through
 * RevenueCat, which talks to both stores. The app has no server, so what is owned is kept in the save and checked with
 * the store at launch.
 */
const ENTITLEMENT = 'no_ads'

/**
 * `store`: a phone with a RevenueCat key. `pretend`: development and the playtest build. `none`: the web, or a build
 * with no key. With no shop, nothing is offered that could not be bought.
 */
export type ShopMode = 'store' | 'pretend' | 'none'

function storeKey(): string | undefined {
  const key = getPlatform() === 'ios' ? import.meta.env.VITE_REVENUECAT_IOS_KEY : import.meta.env.VITE_REVENUECAT_ANDROID_KEY
  return key?.trim() || undefined
}

export function shopMode(): ShopMode {
  if (isMockBuild)
    return 'pretend'
  return isNativePlatform() && storeKey() ? 'store' : 'none'
}

/** What the pretend shop charges. The real price always comes from the store, in the player's own money. */
const PRETEND_OFFER = { id: 'pretend', price: '£3.99' }

export interface Offer { id: string, price: string }
export type Bought = 'bought' | 'cancelled' | 'pending' | 'failed'
export type Restored = 'restored' | 'nothing' | 'failed'

function unlock() {
  game.change(save => save.noAds ? save : { ...save, noAds: true })
}

let connecting: Promise<unknown> | null = null

async function connect() {
  const purchases = await import('@ld/native/purchases')
  connecting ??= purchases.configurePurchases(storeKey()!).catch((error: unknown) => {
    // Forgotten, so the next try starts again instead of failing the same way until the app is restarted.
    connecting = null
    throw error
  })
  await connecting
  return purchases
}

/**
 * Asks the store what is owned, at launch and when the app comes back: a purchase that was waiting for a parent's yes
 * arrives this way. It only ever gives. A new phone can look like a stranger to the store until Restore is pressed, and
 * somebody who has paid must not lose it for that.
 */
export async function checkWhatIsOwned() {
  if (shopMode() !== 'store')
    return
  try {
    const { getActiveEntitlements } = await connect()
    const owned = await getActiveEntitlements()
    if (owned?.includes(ENTITLEMENT))
      unlock()
  }
  catch {
    // No signal. What was saved still stands.
  }
}

async function findOffer(): Promise<Offer | null> {
  if (shopMode() === 'pretend')
    return PRETEND_OFFER
  if (shopMode() === 'none')
    return null
  try {
    const { loadPurchaseOptions } = await connect()
    const [option] = await loadPurchaseOptions()
    return option ? { id: option.id, price: option.price } : null
  }
  catch {
    return null
  }
}

/** The offer with the store's own price. `undefined` while asking, `null` when there is none to be had just now. */
export function useOffer(): Offer | null | undefined {
  const [offer, setOffer] = useState<Offer | null | undefined>(undefined)
  useEffect(() => {
    let wanted = true
    void findOffer().then((found) => {
      if (wanted)
        setOffer(found)
    })
    return () => {
      wanted = false
    }
  }, [])
  return offer
}

export async function buy(offer: Offer): Promise<Bought> {
  if (shopMode() === 'pretend') {
    unlock()
    return 'bought'
  }
  try {
    const { purchase } = await connect()
    const result = await purchase(offer.id)
    if (result !== 'purchased')
      return result
    unlock()
    return 'bought'
  }
  catch {
    return 'failed'
  }
}

export async function restore(): Promise<Restored> {
  if (shopMode() !== 'store')
    return game.getView().save.noAds ? 'restored' : 'nothing'
  try {
    const { restorePurchases } = await connect()
    const owned = await restorePurchases()
    if (!owned.includes(ENTITLEMENT))
      return 'nothing'
    unlock()
    return 'restored'
  }
  catch {
    return 'failed'
  }
}
