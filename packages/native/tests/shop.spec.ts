import type { ShopOptions } from '../src/shop'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createShop } from '../src/shop'

type Product = 'no_ads' | 'mist' | 'mop'
const PRODUCTS: Product[] = ['no_ads', 'mist', 'mop']

/** A stand-in for the phone and its store. */
const phone = vi.hoisted(() => ({
  platform: 'ios' as 'ios' | 'android' | 'web',
  offline: false,
  owned: [] as string[],
  result: 'purchased' as 'purchased' | 'cancelled' | 'pending',
  loaded: false,
  configured: 0,
}))

function answer<T>(value: T): Promise<T> {
  return phone.offline ? Promise.reject(new Error('offline')) : Promise.resolve(value)
}

vi.mock('../src/platform', () => ({ getPlatform: () => phone.platform, isNativePlatform: () => phone.platform !== 'web' }))
vi.mock('../src/purchases', () => ({
  configurePurchases: () => {
    phone.configured++
    return answer(true)
  },
  loadPurchaseOptions: () => {
    phone.loaded = !phone.offline
    return answer([
      { id: 'no_ads', productId: 'no.ads', title: 'No ads', price: '3,49 €' },
      { id: 'mist', productId: 'dog.mist', title: 'Mist', price: '1,99 €' },
      { id: 'hat', productId: 'hat', title: 'A hat we stopped selling', price: '0,99 €' },
    ])
  },
  purchase: () => phone.loaded ? answer(phone.result) : Promise.reject(new Error('Load the purchase options before buying.')),
  restorePurchases: () => answer(phone.owned),
  getActiveEntitlements: () => answer(phone.owned),
}))

function openShop(change: Partial<ShopOptions<Product>> = {}) {
  const owned = new Set<Product>()
  const shop = createShop<Product>({
    products: PRODUCTS,
    keys: { ios: 'ios-key', android: 'android-key' },
    owned: () => [...owned],
    onOwned: products => products.forEach(product => owned.add(product)),
    ...change,
  })
  return { shop, owned: () => [...owned] }
}

beforeEach(() => {
  Object.assign(phone, { platform: 'ios', offline: false, owned: [], result: 'purchased', loaded: false, configured: 0 })
})

describe('where there is a shop', () => {
  it('needs a phone and that store’s key', () => {
    expect(openShop().shop.shopMode()).toBe('store')
    expect(openShop({ keys: { android: 'android-key' } }).shop.shopMode()).toBe('none')
    phone.platform = 'web'
    expect(openShop().shop.shopMode()).toBe('none')
  })

  it('offers nothing where nothing could be bought', async () => {
    phone.platform = 'web'
    const { shop, owned } = openShop()
    expect(await shop.findPrices()).toBeNull()
    expect(await shop.buy('mist')).toBe('failed')
    expect(await shop.restore()).toBe('nothing')
    expect(owned()).toEqual([])
    expect(phone.configured).toBe(0)
  })
})

describe('buying', () => {
  it('shows the store’s own prices, and nothing it does not know', async () => {
    expect(await openShop().shop.findPrices()).toEqual({ no_ads: '3,49 €', mist: '1,99 €' })
  })

  it('gives what was paid for, and anything that comes with it', async () => {
    const { shop, owned } = openShop()
    expect(await shop.buy('mop')).toBe('bought')
    expect(owned()).toEqual(['mop'])
    phone.owned = ['mop', 'no_ads', 'mist']
    expect(await shop.buy('no_ads')).toBe('bought')
    expect(owned()).toEqual(['mop', 'no_ads', 'mist'])
    // Connected once, however many things are asked.
    expect(phone.configured).toBe(1)
  })

  it.each(['cancelled', 'pending'] as const)('gives nothing when it is %s', async (result) => {
    phone.result = result
    const { shop, owned } = openShop()
    expect(await shop.buy('mist')).toBe(result)
    expect(owned()).toEqual([])
  })

  it('fails quietly with no signal, and works on the next try', async () => {
    phone.offline = true
    const { shop, owned } = openShop()
    expect(await shop.findPrices()).toBeNull()
    expect(await shop.buy('mist')).toBe('failed')
    phone.offline = false
    expect(await shop.buy('mist')).toBe('bought')
    expect(owned()).toEqual(['mist'])
  })
})

describe('what is already owned', () => {
  it('comes back with Restore', async () => {
    const { shop, owned } = openShop()
    expect(await shop.restore()).toBe('nothing')
    phone.owned = ['mist', 'hat']
    expect(await shop.restore()).toBe('restored')
    expect(owned()).toEqual(['mist'])
    phone.offline = true
    expect(await shop.restore()).toBe('failed')
  })

  it('is found at launch, and is never taken away', async () => {
    phone.owned = ['no_ads']
    const { shop, owned } = openShop()
    await shop.checkWhatIsOwned()
    expect(owned()).toEqual(['no_ads'])
    phone.owned = []
    await shop.checkWhatIsOwned()
    phone.offline = true
    await shop.checkWhatIsOwned()
    expect(owned()).toEqual(['no_ads'])
  })
})

describe('the pretend shop', () => {
  it('says yes without going near a store', async () => {
    phone.platform = 'web'
    const { shop, owned } = openShop({ pretend: { prices: { no_ads: '£2.99', mist: '£1.99', mop: '£1.99' } } })
    expect((await shop.findPrices())?.no_ads).toBe('£2.99')
    expect(await shop.buy('no_ads')).toBe('bought')
    expect(owned()).toEqual(['no_ads'])
    expect(await shop.restore()).toBe('restored')
    expect(phone.configured).toBe(0)
  })
})
