import { getPlatform, isNativePlatform } from './platform'

/**
 * For a game with no accounts and a few things to buy once each: pay, and it is yours. Bought and restored through
 * RevenueCat, which talks to both stores. What is owned is kept by the app (`onOwned`) and checked with the store at
 * launch, so it works with no signal and with no server.
 */
export interface ShopOptions<Product extends string> {
  /**
   * Everything for sale. A product's name is the name of its entitlement in RevenueCat, and of its package in the current
   * offering. An entitlement may be given by more than one product there, so a bundle needs no code.
   */
  products: readonly Product[]
  /** Public SDK keys, one for each store. Without one there is no shop. */
  keys: { ios?: string, android?: string }
  /** Development and playtest builds: a pretend shop, which charges nothing and says yes. */
  pretend?: { prices: Record<Product, string> } | false
  owned: () => readonly Product[]
  /** Write them down. It may be called with some that are already owned. */
  onOwned: (products: Product[]) => void
}

/** `none`: the web, or a build with no key. With no shop, offer nothing that could not be bought. */
export type ShopMode = 'store' | 'pretend' | 'none'

export type Bought = 'bought' | 'cancelled' | 'pending' | 'failed'
export type Restored = 'restored' | 'nothing' | 'failed'

/** Each price is the store's own, in the player's money. Never write one yourself. */
export type Prices<Product extends string> = Partial<Record<Product, string>>

export interface Shop<Product extends string> {
  shopMode: () => ShopMode
  /** What everything costs. Null when there is no shop, or it is not answering. */
  findPrices: () => Promise<Prices<Product> | null>
  buy: (product: Product) => Promise<Bought>
  /** Apple asks for a button that does this. */
  restore: () => Promise<Restored>
  /**
   * Asks the store what is owned. Call it at launch and when the app comes back: a purchase that was waiting for a
   * parent's yes arrives this way. It only ever gives. A new phone can look like a stranger to the store until Restore
   * is pressed, and somebody who has paid must not lose it for that.
   */
  checkWhatIsOwned: () => Promise<void>
}

export function createShop<Product extends string>({ products, keys, pretend, owned, onOwned }: ShopOptions<Product>): Shop<Product> {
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

  /** The ones this app knows. The store may still hold something it no longer sells. */
  function known(entitlements: readonly string[]): Product[] {
    return products.filter(product => entitlements.includes(product))
  }

  async function findPrices(): Promise<Prices<Product> | null> {
    if (pretend)
      return pretend.prices
    if (shopMode() === 'none')
      return null
    try {
      const { loadPurchaseOptions } = await connect()
      const options = await loadPurchaseOptions()
      const prices: Prices<Product> = {}
      for (const { id, price } of options) {
        const [product] = known([id])
        if (product)
          prices[product] = price
      }
      return Object.keys(prices).length > 0 ? prices : null
    }
    catch {
      return null
    }
  }

  async function buy(product: Product): Promise<Bought> {
    if (pretend) {
      onOwned([product])
      return 'bought'
    }
    if (shopMode() === 'none')
      return 'failed'
    try {
      const { loadPurchaseOptions, purchase, getActiveEntitlements } = await connect()
      // The plugin can only buy what it has loaded in this run of the app.
      await loadPurchaseOptions()
      const result = await purchase(product)
      if (result !== 'purchased')
        return result
      // Everything it unlocked, for a product that comes with another.
      onOwned(known([product, ...await getActiveEntitlements() ?? []]))
      return 'bought'
    }
    catch {
      return 'failed'
    }
  }

  async function restore(): Promise<Restored> {
    if (shopMode() !== 'store')
      return owned().length > 0 ? 'restored' : 'nothing'
    try {
      const { restorePurchases } = await connect()
      const found = known(await restorePurchases())
      if (found.length === 0)
        return 'nothing'
      onOwned(found)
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
      const found = known(await getActiveEntitlements() ?? [])
      if (found.length > 0)
        onOwned(found)
    }
    catch {
      // No signal. What was saved still stands.
    }
  }

  return { shopMode, findPrices, buy, restore, checkWhatIsOwned }
}
