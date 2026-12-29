import type { UnlockOptions } from '../src/unlock'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUnlock } from '../src/unlock'

/** A stand-in for the phone and its store. */
const phone = vi.hoisted(() => ({
  platform: 'ios' as 'ios' | 'android' | 'web',
  offline: false,
  owned: [] as string[],
  result: 'purchased' as 'purchased' | 'cancelled' | 'pending',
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
  loadPurchaseOptions: () => answer([{ id: 'lifetime', productId: 'all', title: 'Everything', price: '4,99 €' }]),
  purchase: () => answer(phone.result),
  restorePurchases: () => answer(phone.owned),
  getActiveEntitlements: () => answer(phone.owned),
}))

function openShop(change: Partial<UnlockOptions> = {}) {
  let unlocked = false
  const shop = createUnlock({
    entitlement: 'everything',
    keys: { ios: 'ios-key', android: 'android-key' },
    isUnlocked: () => unlocked,
    onUnlocked: () => {
      unlocked = true
    },
    ...change,
  })
  return { shop, isUnlocked: () => unlocked }
}

beforeEach(() => {
  Object.assign(phone, { platform: 'ios', offline: false, owned: [], result: 'purchased', configured: 0 })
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
    const { shop } = openShop()
    expect(await shop.findOffer()).toBeNull()
    expect(await shop.restore()).toBe('nothing')
    expect(phone.configured).toBe(0)
  })
})

describe('buying', () => {
  it('shows the store’s own price, and unlocks once it is paid', async () => {
    const { shop, isUnlocked } = openShop()
    const offer = await shop.findOffer()
    expect(offer).toEqual({ id: 'lifetime', price: '4,99 €' })
    expect(await shop.buy(offer!)).toBe('bought')
    expect(isUnlocked()).toBe(true)
    // Connected once, however many things are asked.
    expect(phone.configured).toBe(1)
  })

  it.each(['cancelled', 'pending'] as const)('unlocks nothing when it is %s', async (result) => {
    phone.result = result
    const { shop, isUnlocked } = openShop()
    expect(await shop.buy({ id: 'lifetime', price: '' })).toBe(result)
    expect(isUnlocked()).toBe(false)
  })

  it('fails quietly with no signal, and works on the next try', async () => {
    phone.offline = true
    const { shop, isUnlocked } = openShop()
    expect(await shop.findOffer()).toBeNull()
    expect(await shop.buy({ id: 'lifetime', price: '' })).toBe('failed')
    phone.offline = false
    expect(await shop.buy({ id: 'lifetime', price: '' })).toBe('bought')
    expect(isUnlocked()).toBe(true)
  })
})

describe('what is already owned', () => {
  it('comes back with Restore', async () => {
    const { shop, isUnlocked } = openShop()
    expect(await shop.restore()).toBe('nothing')
    phone.owned = ['everything']
    expect(await shop.restore()).toBe('restored')
    expect(isUnlocked()).toBe(true)
    phone.offline = true
    expect(await shop.restore()).toBe('failed')
  })

  it('is found at launch, and is never taken away', async () => {
    phone.owned = ['everything']
    const { shop, isUnlocked } = openShop()
    await shop.checkWhatIsOwned()
    expect(isUnlocked()).toBe(true)
    phone.owned = []
    await shop.checkWhatIsOwned()
    phone.offline = true
    await shop.checkWhatIsOwned()
    expect(isUnlocked()).toBe(true)
  })
})

describe('the pretend shop', () => {
  it('says yes without going near a store', async () => {
    phone.platform = 'web'
    const { shop, isUnlocked } = openShop({ pretend: { price: '£4.99' } })
    const offer = await shop.findOffer()
    expect(offer?.price).toBe('£4.99')
    expect(await shop.buy(offer!)).toBe('bought')
    expect(isUnlocked()).toBe(true)
    expect(await shop.restore()).toBe('restored')
    expect(phone.configured).toBe(0)
  })
})
