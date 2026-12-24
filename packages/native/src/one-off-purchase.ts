import { getPlatform, isNativePlatform } from './platform'

/**
 * One thing for sale, bought once, in an app with no server: "the full game", "no ads". Bought and restored through
 * RevenueCat, which talks to both stores. What is owned is kept in the app's own save (`onOwned`), and checked with the
 * store at launch.
 *
 * `store`: a phone with a RevenueCat key. `pretend`: development and the playtest build. `none`: the web, or a build
 * with no key. With no shop, offer nothing that could not be bought.
 */
export type ShopMode = 'store' | 'pretend' | 'none'

export interface Offer {
  id: string
  /** Already formatted by the store, in the player's own money. Never write a price anywhere else. */
  price: string
}

/** `pending`: the store has not taken the money yet (Ask to Buy, a slow card). `checkOwned` finds it once it has. */
export type BuyOutcome = 'bought' | 'cancelled' | 'pending' | 'failed'
export type RestoreOutcome = 'restored' | 'nothing' | 'failed'

export interface OneOffPurchaseOptions {
  /** The entitlement's name in RevenueCat. */
  entitlement: string
  /** RevenueCat's public SDK keys. */
  keys: { ios?: string, android?: string }
  /** A pretend shop for development and the playtest build, with the price it shows. Leave out of a live build. */
  pretend?: { price: string, isOwned: () => boolean }
  /** It is theirs: write it in the save. May be called when it already was. */
  onOwned: () => void
}

export interface OneOffPurchase {
  mode: () => ShopMode
  /** The offer, with the store's own price. Null when there is none to be had just now. */
  findOffer: () => Promise<Offer | null>
  buy: (offer: Offer) => Promise<BuyOutcome>
  restore: () => Promise<RestoreOutcome>
  /**
   * Asks the store what is owned, at launch and when the app comes back: a purchase that was waiting for a parent's yes
   * arrives this way. It only ever gives. A new phone can look like a stranger to the store until Restore is pressed,
   * and somebody who has paid must not lose it for that.
   */
  checkOwned: () => Promise<void>
}

export function createOneOffPurchase({ entitlement, keys, pretend, onOwned }: OneOffPurchaseOptions): OneOffPurchase {
  let connecting: Promise<unknown> | null = null

  function storeKey(): string | undefined {
    const platform = getPlatform()
    return platform === 'web' ? undefined : keys[platform]?.trim() || undefined
  }

  function mode(): ShopMode {
    if (pretend)
      return 'pretend'
    return isNativePlatform() && storeKey() ? 'store' : 'none'
  }

  /** The plugin is loaded, and told the key, the first time the shop is needed. */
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

  return {
    mode,
    findOffer: async () => {
      if (pretend)
        return { id: 'pretend', price: pretend.price }
      if (mode() === 'none')
        return null
      try {
        const { loadPurchaseOptions } = await connect()
        const [option] = await loadPurchaseOptions()
        return option ? { id: option.id, price: option.price } : null
      }
      catch {
        return null
      }
    },
    buy: async (offer) => {
      if (mode() === 'none')
        return 'failed'
      try {
        if (!pretend) {
          const { purchase } = await connect()
          const result = await purchase(offer.id)
          if (result !== 'purchased')
            return result
        }
        onOwned()
        return 'bought'
      }
      catch {
        return 'failed'
      }
    },
    restore: async () => {
      if (pretend)
        return pretend.isOwned() ? 'restored' : 'nothing'
      if (mode() === 'none')
        return 'nothing'
      try {
        const { restorePurchases } = await connect()
        const owned = await restorePurchases()
        if (!owned.includes(entitlement))
          return 'nothing'
        onOwned()
        return 'restored'
      }
      catch {
        return 'failed'
      }
    },
    checkOwned: async () => {
      if (mode() !== 'store')
        return
      try {
        const { getActiveEntitlements } = await connect()
        const owned = await getActiveEntitlements()
        if (owned?.includes(entitlement))
          onOwned()
      }
      catch {
        // No signal. What was saved still stands.
      }
    },
  }
}
