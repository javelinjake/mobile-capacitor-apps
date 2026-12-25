import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Which phone it is, and what RevenueCat would say. */
const phone = vi.hoisted(() => ({ platform: 'ios' }))
const store = vi.hoisted(() => ({ configurePurchases: vi.fn(), loadPurchaseOptions: vi.fn(), purchase: vi.fn(), restorePurchases: vi.fn() }))
vi.mock('@ld/native', async original => ({
  ...await original<typeof import('@ld/native')>(),
  getPlatform: () => phone.platform,
  isNativePlatform: () => phone.platform !== 'web',
}))
vi.mock('@ld/native/purchases', () => ({ ...store, purchaseErrorReason: (error: Error) => error.message }))

/** What the build script writes into the app. */
interface Build { target?: 'native' | 'web', env?: string, data?: string, key?: string }
const FOR_THE_STORES: Build = { target: 'native', env: 'prod', data: 'live', key: 'appl_key' }

/** The module as it would be in that build, on that phone. */
async function built({ target, env, data, key }: Build, platform = 'ios') {
  phone.platform = platform
  vi.stubEnv('DEV', false)
  vi.stubEnv('VITE_BUILD_TARGET', target)
  vi.stubEnv('VITE_APP_ENV', env)
  vi.stubEnv('VITE_DATA_MODE', data)
  vi.stubEnv('VITE_REVENUECAT_IOS_KEY', key)
  vi.resetModules()
  return import('@/lib/ticket-store')
}

beforeEach(() => {
  store.configurePurchases.mockResolvedValue(true)
  store.loadPurchaseOptions.mockResolvedValue([
    { id: 'hat', productId: 'a_hat', title: 'A hat', price: '£1.99' },
    { id: 'ticket', productId: 'village_ticket', title: 'The ticket', price: '6,99 €' },
  ])
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

describe('where the ticket comes from', () => {
  it.each<[string, Build, string, string]>([
    ['is the store, in a build for the stores', FOR_THE_STORES, 'ios', 'store'],
    ['is nowhere, in a build for the stores with its key left out', { ...FOR_THE_STORES, key: '' }, 'ios', 'shut'],
    ['is nowhere, in a staging build with no key', { target: 'native', env: 'staging', data: 'live' }, 'android', 'shut'],
    ['is nowhere, in a phone build that does not say what it is', { target: 'native' }, 'android', 'shut'],
    ['is nowhere, in a dev build that talks to real services', { target: 'native', env: 'dev', data: 'live' }, 'ios', 'shut'],
    ['is nowhere, when a web build has ended up inside a phone app', { target: 'web', env: 'production' }, 'android', 'shut'],
    ['is free, in a playtest build', { target: 'native', env: 'dev', data: 'mock' }, 'android', 'test'],
    ['is free, on a page in a browser', { target: 'web', env: 'production' }, 'web', 'test'],
  ])('%s', async (_, build, platform, expected) => {
    // 1. Set up: the game as that build has it, on that phone
    const { ticketOffice } = await built(build, platform)

    // 2. Do one thing: ask where the ticket comes from
    const office = ticketOffice()

    // 3. Check: only a playtest build and a browser ever give it away
    expect(office).toBe(expected)
  })

  it('is a store with a key of its own on each kind of phone', async () => {
    // 1. Set up: a build with Apple’s key and not Google’s, on an Android phone
    const { ticketOffice } = await built(FOR_THE_STORES, 'android')

    // 2. Do one thing: ask where the ticket comes from
    const office = ticketOffice()

    // 3. Check: Apple’s key is no use there
    expect(office).toBe('shut')
  })
})

describe('the store', () => {
  it('names the price in its own words', async () => {
    // 1. Set up: a store with two things in it, that prices in euros
    const { loadPrice } = await built(FOR_THE_STORES)

    // 2. Do one thing: ask what the ticket costs
    const price = await loadPrice()

    // 3. Check: the ticket, not the hat, exactly as the store wrote it
    expect(price).toEqual({ kind: 'for-sale', option: 'ticket', price: '6,99 €' })
  })

  it('has no price when it has never heard of the ticket', async () => {
    // 1. Set up: a store nobody has put the ticket in
    store.loadPurchaseOptions.mockResolvedValue([])
    const { loadPrice } = await built(FOR_THE_STORES)

    // 2. Do one thing: ask what the ticket costs
    const price = await loadPrice()

    // 3. Check: a failure, and not a price of nothing
    expect(price).toEqual({ kind: 'failed' })
  })

  it.each([
    ['NETWORK_ERROR', 'offline'],
    ['OfflineConnectionError', 'offline'],
    ['StoreProblemError', 'failed'],
  ])('that stops with %s is %s', async (reason, expected) => {
    // 1. Set up: a store that stops half way
    store.loadPurchaseOptions.mockRejectedValue(new Error(reason))
    store.purchase.mockRejectedValue(new Error(reason))
    store.restorePurchases.mockRejectedValue(new Error(reason))
    const { loadPrice, buyTicket, findTicket } = await built(FOR_THE_STORES)

    // 2. Do one thing: ask it for everything there is
    const answers = [(await loadPrice()).kind, await buyTicket('ticket'), await findTicket()]

    // 3. Check: the same trouble each time, and never a ticket
    expect(answers).toEqual([expected, expected, expected])
  })

  it('is opened once, and tried again after it would not open', async () => {
    // 1. Set up: a store that will not open the first time
    store.configurePurchases.mockRejectedValueOnce(new Error('NetworkError'))
    const { loadPrice } = await built(FOR_THE_STORES)
    const first = await loadPrice()

    // 2. Do one thing: ask twice more
    const later = [await loadPrice(), await loadPrice()]

    // 3. Check: no connection, then a price both times, with the store opened once for the pair
    expect(first).toEqual({ kind: 'offline' })
    expect(later.map(({ kind }) => kind)).toEqual(['for-sale', 'for-sale'])
    expect(store.configurePurchases).toHaveBeenCalledTimes(2)
    expect(store.configurePurchases).toHaveBeenLastCalledWith('appl_key')
  })
})

describe('buying the ticket', () => {
  it.each([
    ['purchased', 'bought'],
    ['cancelled', 'cancelled'],
    ['pending', 'pending'],
  ])('that the store calls %s is %s', async (answer, expected) => {
    // 1. Set up: a store that gives that answer
    store.purchase.mockResolvedValue(answer)
    const { buyTicket } = await built(FOR_THE_STORES)

    // 2. Do one thing: buy it
    const result = await buyTicket('ticket')

    // 3. Check: the right one was asked for, and only a sale is a sale
    expect(store.purchase).toHaveBeenCalledWith('ticket')
    expect(result).toBe(expected)
  })

  it('gives it to you when the store says you already have it', async () => {
    // 1. Set up: Google Play, where it was bought on another phone
    store.purchase.mockRejectedValue(new Error('ProductAlreadyPurchasedError'))
    store.restorePurchases.mockResolvedValue(['ticket'])
    const { buyTicket } = await built(FOR_THE_STORES)

    // 2. Do one thing: try to buy it again
    const result = await buyTicket('ticket')

    // 3. Check: it was found, and nothing was sold
    expect(result).toBe('found')
  })
})

describe('looking for a ticket you bought before', () => {
  it.each([
    ['is there', ['ticket'], 'found'],
    ['is not there', [], 'none'],
    ['is not there, but something else is', ['hat'], 'none'],
  ])('%s', async (_, owned, expected) => {
    // 1. Set up: a store account with those things on it
    store.restorePurchases.mockResolvedValue(owned)
    const { findTicket } = await built(FOR_THE_STORES)

    // 2. Do one thing: look for the ticket
    const found = await findTicket()

    // 3. Check: only the ticket counts
    expect(found).toBe(expected)
  })
})
