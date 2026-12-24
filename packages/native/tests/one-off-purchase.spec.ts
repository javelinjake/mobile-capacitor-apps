import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createOneOffPurchase } from '../src/one-off-purchase'

/** A phone, and a stand-in for the store behind it. */
const phone = vi.hoisted(() => ({ native: true, platform: 'ios' }))
const store = vi.hoisted(() => ({ owned: [] as string[] | null, offers: [{ id: 'full', price: '£2.99' }], result: 'purchased', failing: false, connections: 0 }))

function orFail<T>(value: T): T {
  if (store.failing)
    throw new Error('offline')
  return value
}

vi.mock('../src/platform', () => ({ isNativePlatform: () => phone.native, getPlatform: () => phone.platform }))
vi.mock('../src/purchases', () => ({
  configurePurchases: async () => {
    store.connections += 1
    return orFail(true)
  },
  loadPurchaseOptions: async () => orFail(store.offers),
  purchase: async () => orFail(store.result),
  restorePurchases: async () => orFail(store.owned),
  getActiveEntitlements: async () => orFail(store.owned),
}))

const keys = { ios: 'appl_test', android: '' }

function shopWith(options: Partial<Parameters<typeof createOneOffPurchase>[0]> = {}) {
  const onOwned = vi.fn()
  return { onOwned, shop: createOneOffPurchase({ entitlement: 'full_game', keys, onOwned, ...options }) }
}

beforeEach(() => {
  Object.assign(phone, { native: true, platform: 'ios' })
  Object.assign(store, { owned: [], offers: [{ id: 'full', price: '£2.99' }], result: 'purchased', failing: false, connections: 0 })
})

describe('createOneOffPurchase', () => {
  it('has a shop on a phone with a key, and none on the web or without one', () => {
    const { shop } = shopWith()
    expect(shop.mode()).toBe('store')
    phone.platform = 'android'
    expect(shop.mode()).toBe('none')
    Object.assign(phone, { native: false, platform: 'web' })
    expect(shop.mode()).toBe('none')
  })

  it('offers it at the store’s price, and offers nothing with no shop or no signal', async () => {
    const { shop } = shopWith()
    expect(await shop.findOffer()).toEqual({ id: 'full', price: '£2.99' })
    store.failing = true
    expect(await shop.findOffer()).toBeNull()
    Object.assign(phone, { native: false, platform: 'web' })
    expect(await shop.findOffer()).toBeNull()
  })

  it('unlocks only once the money has been taken', async () => {
    const { shop, onOwned } = shopWith()
    for (const result of ['cancelled', 'pending']) {
      store.result = result
      expect(await shop.buy({ id: 'full', price: '£2.99' })).toBe(result)
    }
    expect(onOwned).not.toHaveBeenCalled()
    store.result = 'purchased'
    expect(await shop.buy({ id: 'full', price: '£2.99' })).toBe('bought')
    expect(onOwned).toHaveBeenCalledTimes(1)
  })

  it('restores what was bought, and says when there is nothing or no answer', async () => {
    const { shop, onOwned } = shopWith()
    expect(await shop.restore()).toBe('nothing')
    store.failing = true
    expect(await shop.restore()).toBe('failed')
    expect(onOwned).not.toHaveBeenCalled()
    Object.assign(store, { failing: false, owned: ['full_game'] })
    expect(await shop.restore()).toBe('restored')
    expect(onOwned).toHaveBeenCalledTimes(1)
  })

  it('finds a purchase approved while the app was away, and takes nothing back', async () => {
    const { shop, onOwned } = shopWith()
    for (const owned of [[], null]) {
      store.owned = owned
      await shop.checkOwned()
    }
    store.failing = true
    await shop.checkOwned()
    expect(onOwned).not.toHaveBeenCalled()
    Object.assign(store, { failing: false, owned: ['full_game'] })
    await shop.checkOwned()
    expect(onOwned).toHaveBeenCalledTimes(1)
  })

  it('tries to connect again after a failure, and only connects once after that', async () => {
    const { shop } = shopWith()
    store.failing = true
    await shop.findOffer()
    store.failing = false
    await shop.findOffer()
    await shop.findOffer()
    expect(store.connections).toBe(2)
  })

  it('sells to anybody in the pretend shop, without touching the store', async () => {
    let isOwned = false
    const { shop, onOwned } = shopWith({ pretend: { price: '£9.99', isOwned: () => isOwned } })
    expect(shop.mode()).toBe('pretend')
    expect(await shop.findOffer()).toEqual({ id: 'pretend', price: '£9.99' })
    expect(await shop.restore()).toBe('nothing')
    expect(await shop.buy({ id: 'pretend', price: '£9.99' })).toBe('bought')
    isOwned = true
    expect(await shop.restore()).toBe('restored')
    expect(onOwned).toHaveBeenCalledTimes(1)
    expect(store.connections).toBe(0)
  })
})
