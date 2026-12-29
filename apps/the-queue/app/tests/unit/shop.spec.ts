import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** The store, and who has bought what there. It outlives the app being deleted. */
const store = vi.hoisted(() => ({ asked: 0, offline: false, owned: [] as string[], result: 'purchased' as 'purchased' | 'cancelled' | 'pending' }))
vi.mock('../../../../../packages/native/src/purchases', () => {
  const answer = <T>(value: T) => {
    store.asked++
    return store.offline ? Promise.reject(new Error('offline')) : Promise.resolve(value)
  }
  return {
    configurePurchases: () => answer(true),
    loadPurchaseOptions: () => answer([{ id: 'lifetime', productId: 'the_rest', title: 'The rest', price: '3,49 €' }]),
    purchase: () => {
      if (store.result === 'purchased')
        store.owned = ['the_rest']
      return answer(store.result)
    },
    restorePurchases: () => answer(store.owned),
    getActiveEntitlements: () => answer(store.owned),
  }
})
vi.mock('../../../../../packages/native/src/platform', async original => ({ ...await original<object>(), getPlatform: () => 'ios', isNativePlatform: () => true }))
// The phone's own storage, which goes when the app is deleted.
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    configure: async () => undefined,
    get: async ({ key }: { key: string }) => ({ value: localStorage.getItem(key) }),
    set: async ({ key, value }: { key: string, value: string }) => localStorage.setItem(key, value),
    remove: async ({ key }: { key: string }) => localStorage.removeItem(key),
  },
}))

/** Opens the app a player gets, with whatever is on the phone. */
async function openApp() {
  vi.resetModules()
  const { game } = await import('@/lib/game/game')
  const shop = await import('@/lib/services/shop')
  await game.boot()
  await shop.checkForAYes()
  return { game, shop, isPaid: () => game.getView().save.paid }
}

const deleteTheApp = () => localStorage.clear()

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'live')
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_REVENUECAT_IOS_KEY', 'appl_test')
  Object.assign(store, { asked: 0, offline: false, owned: [], result: 'purchased' })
  localStorage.clear()
})
afterEach(() => vi.unstubAllEnvs())

describe('the one purchase', () => {
  it('opens the rest, and stays open with no signal', async () => {
    // 1. Set up: buy it
    const app = await openApp()
    expect(await app.shop.buy({ id: 'lifetime', price: '3,49 €' })).toBe('bought')
    await app.game.pause()
    app.game.dispose()
    // 2. Do one thing: open the app on a plane
    store.offline = true
    const again = await openApp()
    // 3. Check: still paid for
    expect(again.isPaid()).toBe(true)
  })

  it('comes back after the app’s been deleted', async () => {
    // 1. Set up: buy it, then delete the app
    const first = await openApp()
    await first.shop.buy({ id: 'lifetime', price: '3,49 €' })
    await first.game.pause()
    first.game.dispose()
    deleteTheApp()
    const second = await openApp()
    expect(second.isPaid()).toBe(false)
    // 2. Do one thing: press Restore purchase
    const outcome = await second.shop.restore()
    // 3. Check: everything's open again
    expect(outcome).toBe('restored')
    expect(second.isPaid()).toBe(true)
  })

  it('opens nothing if they change their mind, or the store can’t be reached', async () => {
    const app = await openApp()
    store.result = 'cancelled'
    expect(await app.shop.buy({ id: 'lifetime', price: '3,49 €' })).toBe('cancelled')
    store.offline = true
    expect(await app.shop.restore()).toBe('failed')
    expect(app.isPaid()).toBe(false)
  })

  it('opens by itself once a parent has said yes', async () => {
    // 1. Set up: it needs a yes from somebody else
    const app = await openApp()
    store.result = 'pending'
    expect(await app.shop.buy({ id: 'lifetime', price: '3,49 €' })).toBe('pending')
    expect(app.isPaid()).toBe(false)
    await app.game.pause()
    app.game.dispose()
    // 2. Do one thing: they say yes, and the app's opened again
    store.owned = ['the_rest']
    const again = await openApp()
    // 3. Check: it's open
    expect(again.isPaid()).toBe(true)
  })

  it('doesn’t speak to the store until it’s asked to', async () => {
    const app = await openApp()
    app.game.join()
    await app.game.pause()
    await app.game.resume()
    expect(store.asked).toBe(0)
  })
})
