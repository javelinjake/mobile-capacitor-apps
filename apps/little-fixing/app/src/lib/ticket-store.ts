import { getPlatform, isNativePlatform } from '@ld/native'

/**
 * The one thing the game sells: every place there is, and every chapter added later. Apple or Google takes the money,
 * through RevenueCat, and the price is always the store's own words. There is no account and no server: the village's save
 * holds the ticket, and the store remembers who bought it.
 */

/** In App Store Connect, Google Play and RevenueCat: a product you buy once, and what buying it gives you. */
export const TICKET = { product: 'village_ticket', entitlement: 'ticket' } as const

/**
 * The free ticket is for a build nobody can buy from: a phone build made with `APP_ENV=dev`, or a page in a browser. The
 * build itself writes these in, so in a build for the stores both are plain `false`, and there is no answer left in
 * `ticketOffice` that gives the ticket away. The first is also what lets the Playtest page in.
 */
export const IS_DEV_BUILD = import.meta.env.DEV
  || (import.meta.env.VITE_BUILD_TARGET === 'native' && import.meta.env.VITE_APP_ENV === 'dev' && import.meta.env.VITE_DATA_MODE !== 'live')
const IS_WEB_BUILD = import.meta.env.VITE_BUILD_TARGET !== 'native'

/** What a test build says where the price would be. */
export const TEST_WORDS = IS_DEV_BUILD || IS_WEB_BUILD ? 'This is a test build, so there’s no store and nothing to pay.' : ''

/** `store`: it is for sale. `test`: no store here, so it is free. `shut`: a real build whose store has not been set up. */
export type TicketOffice = 'store' | 'test' | 'shut'

export function ticketOffice(): TicketOffice {
  if (isNativePlatform() && storeKey())
    return 'store'
  // A web build that has ended up inside a phone app is not a page in a browser, and gives nothing away.
  return IS_DEV_BUILD || (IS_WEB_BUILD && !isNativePlatform()) ? 'test' : 'shut'
}

/** RevenueCat's public key for this phone. Not a secret: it ships in the app. */
function storeKey(): string | undefined {
  const keys: Partial<Record<string, string>> = { ios: import.meta.env.VITE_REVENUECAT_IOS_KEY, android: import.meta.env.VITE_REVENUECAT_ANDROID_KEY }
  return keys[getPlatform()]
}

/** What the store is asked for, loaded only when it is needed: a browser never has any of it. */
const plugin = () => import('@ld/native/purchases')

let opening: Promise<Awaited<ReturnType<typeof plugin>>> | null = null
/** Opens the store, once. After a failure the next one to ask tries again. */
function openStore() {
  opening ??= plugin().then(async (store) => {
    await store.configurePurchases(storeKey() ?? '')
    return store
  }).catch((error: unknown) => {
    opening = null
    throw error
  })
  return opening
}

/** Why the store could not say yes or no. */
export type StoreTrouble = 'offline' | 'failed'

/** RevenueCat's names for it, which come back with or without the underscores. */
const nameOf = (error: unknown) => plugin().then(store => store.purchaseErrorReason(error).replaceAll('_', '').toLowerCase(), () => 'unknown')

async function troubleOf(error: unknown): Promise<StoreTrouble> {
  return ['networkerror', 'offlineconnectionerror'].includes(await nameOf(error)) ? 'offline' : 'failed'
}

export type TicketPrice
  = | { kind: 'for-sale', option: string, /** As the store writes it: "£3.99". */ price: string }
    | { kind: StoreTrouble }

/** Asks the store what the ticket costs. A store that has never heard of it counts as a failure. */
export async function loadPrice(): Promise<TicketPrice> {
  try {
    const { loadPurchaseOptions } = await openStore()
    const found = (await loadPurchaseOptions()).find(({ productId }) => productId === TICKET.product)
    return found ? { kind: 'for-sale', option: found.id, price: found.price } : { kind: 'failed' }
  }
  catch (error) {
    return { kind: await troubleOf(error) }
  }
}

/**
 * `found`: it was theirs already, so they have it and nothing was sold. `pending`: the store is waiting for a grown-up, or
 * for the money, and nobody has paid yet.
 */
export async function buyTicket(option: string): Promise<'bought' | 'found' | 'cancelled' | 'pending' | StoreTrouble> {
  try {
    const { purchase } = await openStore()
    const result = await purchase(option)
    return result === 'purchased' ? 'bought' : result
  }
  catch (error) {
    // Google Play will not sell it twice. It is theirs already, so they get it.
    if (await nameOf(error) === 'productalreadypurchasederror')
      return await findTicket() === 'found' ? 'found' : 'failed'
    return troubleOf(error)
  }
}

/** "I have one": bought before, on this phone or another with the same store account. */
export async function findTicket(): Promise<'found' | 'none' | StoreTrouble> {
  try {
    const { restorePurchases } = await openStore()
    return (await restorePurchases()).includes(TICKET.entitlement) ? 'found' : 'none'
  }
  catch (error) {
    return troubleOf(error)
  }
}
