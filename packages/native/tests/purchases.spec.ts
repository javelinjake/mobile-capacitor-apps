import { describe, expect, it, vi } from 'vitest'

/** A stand-in for the RevenueCat plugin: what it says this person owns, or that it has no answer. */
const store = vi.hoisted(() => ({ native: true, owned: {} as Record<string, unknown>, failing: false }))

vi.mock('../src/platform', () => ({ isNativePlatform: () => store.native }))
vi.mock('@revenuecat/purchases-capacitor', () => ({
  PURCHASES_ERROR_CODE: {},
  Purchases: {
    getCustomerInfo: async () => {
      if (store.failing)
        throw new Error('offline')
      return { customerInfo: { entitlements: { active: store.owned } } }
    },
  },
}))

describe('getActiveEntitlements', () => {
  it('lists what this person owns', async () => {
    const { getActiveEntitlements } = await import('../src/purchases')
    store.owned = { no_ads: {} }

    expect(await getActiveEntitlements()).toEqual(['no_ads'])
  })

  it('says it does not know, rather than "nothing", when the store has no answer', async () => {
    const { getActiveEntitlements } = await import('../src/purchases')
    store.failing = true
    expect(await getActiveEntitlements()).toBeNull()

    store.failing = false
    store.native = false
    expect(await getActiveEntitlements()).toBeNull()
  })
})
