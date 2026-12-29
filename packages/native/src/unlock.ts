import { useEffect, useState } from 'react'
import { getPlatform, isNativePlatform } from './platform'

/**
 * For a game with no server and one thing to buy: pay once, and it is yours. Bought and restored through RevenueCat,
 * which talks to both stores. What is owned is kept by the app (`onUnlocked`) and checked with the store at launch.
 */
export interface UnlockOptions {
  /** The RevenueCat entitlement the purchase gives. */
  entitlement: string
  /** Public SDK keys, one for each store. Without one there is no shop. */
  keys: { ios?: string, android?: string }
  /** Development and playtest builds: a pretend shop, which charges nothing and says yes. */
  pretend?: { price: string } | false
  isUnlocked: () => boolean
  /** Write it down. It may be called again when it is already unlocked. */
  onUnlocked: () => void
}

/** `none`: the web, or a build with no key. With no shop, offer nothing that could not be bought. */
export type ShopMode = 'store' | 'pretend' | 'none'

/** `price` is the store's own, in the player's money. Never write one yourself. */
export interface Offer { id: string, price: string }
export type Bought = 'bought' | 'cancelled' | 'pending' | 'failed'
export type Restored = 'restored' | 'nothing' | 'failed'

export interface Unlock {
  shopMode: () => ShopMode
  /** Null when there is no shop, or it is not answering. */
  findOffer: () => Promise<Offer | null>
  /** The offer, for a screen. `undefined` while asking, `null` when there is none to be had just now. */
  useOffer: () => Offer | null | undefined
  buy: (offer: Offer) => Promise<Bought>
  /** Apple asks for a button that does this. */
  restore: () => Promise<Restored>
  /**
   * Asks the store what is owned. Call it at launch and when the app comes back: a purchase that was waiting for a
   * parent's yes arrives this way. It only ever gives. A new phone can look like a stranger to the store until Restore
   * is pressed, and somebody who has paid must not lose it for that.
   */
  checkWhatIsOwned: () => Promise<void>
}

const PRETEND_ID = 'pretend'

export function createUnlock(options: UnlockOptions): Unlock {
  const { entitlement, keys, pretend, isUnlocked, onUnlocked } = options
  let connecting: Promise<unknown> | null = null

  function storeKey(): string | undefined {
    const key = getPlatform() === 'ios' ? keys.ios : keys.android
    return key?.trim() || undefined
  }

  function shopMode(): ShopMode {
    if (pretend)
      return 'pretend'
    return isNativePlatform() && storeKey() ? 'store' : 'none'
  }

  async function connect() {
    const purchases = await import('./purchases')
    connecting ??= purchases.configurePurchases(storeKey()!).catch((error: unknown) => {
      // Forgotten, so the next try starts again instead of failing the same way until the app is restarted.
      connecting = null
      throw error
    })
    await connecting
    return purchases
  }

  async function findOffer(): Promise<Offer | null> {
    if (pretend)
      return { id: PRETEND_ID, price: pretend.price }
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

  function useOffer() {
    const [offer, setOffer] = useState<Offer | null | undefined>(undefined)
    useEffect(() => {
      let isWanted = true
      void findOffer().then((found) => {
        if (isWanted)
          setOffer(found)
      })
      return () => {
        isWanted = false
      }
    }, [])
    return offer
  }

  async function buy(offer: Offer): Promise<Bought> {
    if (pretend) {
      onUnlocked()
      return 'bought'
    }
    try {
      const { purchase } = await connect()
      const result = await purchase(offer.id)
      if (result !== 'purchased')
        return result
      onUnlocked()
      return 'bought'
    }
    catch {
      return 'failed'
    }
  }

  async function restore(): Promise<Restored> {
    if (shopMode() !== 'store')
      return isUnlocked() ? 'restored' : 'nothing'
    try {
      const { restorePurchases } = await connect()
      const owned = await restorePurchases()
      if (!owned.includes(entitlement))
        return 'nothing'
      onUnlocked()
      return 'restored'
    }
    catch {
      return 'failed'
    }
  }

  async function checkWhatIsOwned() {
    if (shopMode() !== 'store')
      return
    try {
      const { getActiveEntitlements } = await connect()
      const owned = await getActiveEntitlements()
      if (owned?.includes(entitlement))
        onUnlocked()
    }
    catch {
      // No signal. What was saved still stands.
    }
  }

  return { shopMode, findOffer, useOffer, buy, restore, checkWhatIsOwned }
}
