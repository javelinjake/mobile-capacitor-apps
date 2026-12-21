import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { linkGuest } from '@ld/backend'
import { seasonOf } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { keepAccountClub } from '../../cms/game/guest-link'
import { act, found } from './game-helpers'
import { boot, call, guest, Session } from './harness'

const T0 = Date.UTC(2026, 10, 9, 12)
const PASSWORD = 'a-long-test-password'

let payload: Payload

/** An email account, confirmed, the way a player who registered on another device would have one. */
async function register(session: Session, email: string) {
  const signUp = await session.post('/api/auth/sign-up/email', { email, password: PASSWORD, name: 'Player' })
  expect(signUp.status).toBe(200)
  const users = await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })
  await payload.update({ collection: 'users', id: users.docs[0].id, data: { emailVerified: true }, overrideAccess: true })
  return Number(users.docs[0].id)
}

async function signIn(session: Session, email: string) {
  const response = await session.post('/api/auth/sign-in/email', { email, password: PASSWORD })
  expect(response.status).toBe(200)
  const me = await session.get('/api/auth/get-session')
  return Number(me.json.user.id)
}

const clubsOf = async (owner: number) => (await payload.find({ collection: 'clubs', where: { owner: { equals: owner } }, overrideAccess: true })).docs
const userOf = (id: number) => payload.findByID({ collection: 'users', id, overrideAccess: true, disableErrors: true })
async function countOf(collection: 'cards' | 'fixtures' | 'ledger' | 'idempotency-keys', owner: number) {
  return (await payload.count({ collection, where: { owner: { equals: owner } }, overrideAccess: true })).totalDocs
}

beforeAll(async () => {
  payload = await boot()
})

/** A store purchase, as RevenueCat's webhook reports it (the secret is in vitest.integration.config.ts). */
function bought(userId: number | string, id: string, productId: string) {
  return call('POST', '/api/purchases/revenuecat', {
    origin: null,
    headers: { authorization: 'Bearer test-revenuecat-secret' },
    body: { api_version: '1.0', event: { id, type: 'NON_RENEWING_PURCHASE', app_user_id: String(userId), product_id: productId, transaction_id: `tx-${id}`, environment: 'PRODUCTION' } },
  })
}

describe('a guest signing in', () => {
  it('to an account that already has a club gets that club, and the guest club is deleted', async () => {
    // Device A: the player's account and club.
    const deviceA = new Session()
    const accountId = await register(deviceA, 'ada@example.com')
    await signIn(deviceA, 'ada@example.com')
    const original = await found(deviceA, T0, 'Ada United')
    const cards = await countOf('cards', accountId)

    // Device B: a guest plays first, then signs in with the same account.
    const deviceB = await guest('bearer')
    const guestId = deviceB.user!.id
    await found(deviceB, T0, 'Guest Rovers')
    expect(await countOf('cards', guestId)).toBeGreaterThan(0)

    expect(await signIn(deviceB, 'ada@example.com')).toBe(accountId)

    const clubs = await clubsOf(accountId)
    expect(clubs).toHaveLength(1)
    expect(clubs[0].id).toBe(original.club.id)
    expect(clubs[0].name).toBe('Ada United')
    expect(await countOf('cards', accountId)).toBe(cards)
    // Nothing of the guest's is left behind, under either owner.
    expect(await clubsOf(guestId)).toHaveLength(0)
    expect(await countOf('cards', guestId)).toBe(0)
    expect(await countOf('fixtures', guestId)).toBe(0)
    expect(await countOf('ledger', guestId)).toBe(0)
    expect(await countOf('idempotency-keys', guestId)).toBe(0)
    // The guest user itself is deleted (a stored response left on it once kept it, with a working session).
    expect(await userOf(guestId)).toBeNull()

    // And device B now plays the account's club.
    const synced = (await act(deviceB, 'sync', {}, { at: T0 })).json as GameResponse
    expect(synced.club.name).toBe('Ada United')
    expect(synced.cards).toHaveLength(cards)
  })

  it('to an account that already has a club brings what they paid for, though the guest club goes', async () => {
    const deviceA = new Session()
    const accountId = await register(deviceA, 'hedy@example.com')
    await signIn(deviceA, 'hedy@example.com')
    const original = await found(deviceA, Date.now(), 'Hedy Athletic')
    const gemsBefore = original.club.state.idle.gems

    // On another phone, as a guest: gems and the League Pass, paid for.
    const deviceB = await guest('bearer')
    await found(deviceB, Date.now(), 'Guest Wanderers')
    expect((await bought(deviceB.user!.id, 'guest-gems', 'pp_gems_500')).status).toBe(200)
    expect((await bought(deviceB.user!.id, 'guest-pass', 'pp_league_pass')).status).toBe(200)

    expect(await signIn(deviceB, 'hedy@example.com')).toBe(accountId)
    const synced = (await act(deviceB, 'sync', {}, { at: Date.now() })).json as GameResponse
    expect(synced.club.name).toBe('Hedy Athletic')
    expect(synced.club.state.idle.gems).toBeGreaterThanOrEqual(gemsBefore + 550)
    expect(synced.club.state.idle.passSeason).toBe(seasonOf(Date.now(), (await import('@ld/pixel-pitch-core')).DEFAULT_CONFIG))
    const carried = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: accountId } }, { reason: { equals: 'purchase-carried' } }] }, overrideAccess: true })
    expect(carried.docs.map(entry => entry.amount)).toEqual([550])
  })

  it('to a new account keeps the guest club and everything in it', async () => {
    const device = await guest()
    const guestId = device.user!.id
    const made = await found(device, T0, 'Saved Athletic')
    const cards = await countOf('cards', guestId)

    // Registering from the guest session, then signing in once the email is confirmed.
    const accountId = await register(device, 'grace@example.com')
    expect(await signIn(device, 'grace@example.com')).toBe(accountId)

    const clubs = await clubsOf(accountId)
    expect(clubs).toHaveLength(1)
    expect(clubs[0].id).toBe(made.club.id)
    expect(await countOf('cards', accountId)).toBe(cards)
    expect(await clubsOf(guestId)).toHaveLength(0)
    expect(await countOf('idempotency-keys', guestId)).toBe(0)
    expect(await userOf(guestId)).toBeNull()
  })

  it('keeps what the guest is entitled to, and an active entitlement is never replaced by a lapsed one', async () => {
    const deviceA = new Session()
    const accountId = await register(deviceA, 'mary@example.com')
    await signIn(deviceA, 'mary@example.com')
    await found(deviceA, T0, 'Mary City')
    const entitle = (owner: number, entitlement: string, active: boolean) => payload.create({ collection: 'entitlements', data: { owner, entitlement, active, productId: `p-${entitlement}` }, overrideAccess: true })
    await entitle(accountId, 'licence', false)

    const deviceB = await guest('bearer')
    const guestId = deviceB.user!.id
    await found(deviceB, T0, 'Guest Town')
    await entitle(guestId, 'licence', true)
    await entitle(guestId, 'pass', true)

    expect(await signIn(deviceB, 'mary@example.com')).toBe(accountId)
    const held = await payload.find({ collection: 'entitlements', where: { owner: { equals: accountId } }, sort: 'entitlement', overrideAccess: true })
    expect(held.docs.map(row => [row.entitlement, row.active])).toEqual([['licence', true], ['pass', true]])
    expect((await payload.count({ collection: 'entitlements', where: { owner: { equals: guestId } }, overrideAccess: true })).totalDocs).toBe(0)
    expect(await userOf(guestId)).toBeNull()
  })

  it('before founding a club (signing in from the welcome screen) just signs in', async () => {
    const device = await guest()
    const accountId = await signIn(device, 'ada@example.com')
    const synced = (await act(device, 'sync', {}, { at: T0 })).json as GameResponse
    expect(synced.club.name).toBe('Ada United')
    expect(await clubsOf(accountId)).toHaveLength(1)
  })
})

describe('a guest link that fails part way, or runs twice', () => {
  const gemsOf = async (owner: number) => ((await clubsOf(owner))[0]?.state as { idle?: { gems?: number } } | undefined)?.idle?.gems
  const carriedRows = async (accountId: number) => (await payload.find({ collection: 'purchase-events', where: { and: [{ appUserId: { equals: String(accountId) } }, { type: { equals: 'CARRY' } }] }, overrideAccess: true })).docs

  async function accountAndPayingGuest(email: string) {
    const deviceA = new Session()
    const accountId = await register(deviceA, email)
    await signIn(deviceA, email)
    await found(deviceA, Date.now(), 'Account FC')
    const deviceB = await guest('bearer')
    const guestId = deviceB.user!.id
    await found(deviceB, Date.now(), 'Guest FC')
    expect((await bought(guestId, `${email}-gems`, 'pp_gems_500')).status).toBe(200)
    return { accountId, guestId }
  }

  it('leaves the guest and the account exactly as they were, and the retry carries each purchase once', async () => {
    const { accountId, guestId } = await accountAndPayingGuest('ida@example.com')
    const before = { account: await gemsOf(accountId), guestCards: await countOf('cards', guestId), accountCards: await countOf('cards', accountId) }

    // The policy pays the guest's purchases into the account's club, then (a bug, or a failure after it) the save is
    // moved into an account that has one already, refused at the clubs. Nothing of any of it may stay.
    const failing: typeof keepAccountClub = async (input) => {
      await keepAccountClub(input)
      return 'move' as const
    }
    await expect(linkGuest(payload, guestId, accountId, failing)).rejects.toThrow()
    expect(await clubsOf(guestId)).toHaveLength(1)
    expect(await countOf('cards', guestId)).toBe(before.guestCards)
    expect(await countOf('cards', accountId)).toBe(before.accountCards)
    expect(await gemsOf(accountId)).toBe(before.account)
    expect(await carriedRows(accountId)).toHaveLength(0)

    await linkGuest(payload, guestId, accountId, keepAccountClub)
    expect(await gemsOf(accountId)).toBe(before.account! + 550)
    expect(await clubsOf(guestId)).toHaveLength(0)
    expect(await carriedRows(accountId)).toHaveLength(1)

    // Run again (a retried request): nothing more is paid or recorded.
    await linkGuest(payload, guestId, accountId, keepAccountClub)
    expect(await gemsOf(accountId)).toBe(before.account! + 550)
    expect(await carriedRows(accountId)).toHaveLength(1)
  })

  it('refunds a carried purchase from the account it was carried to, once', async () => {
    const { accountId, guestId } = await accountAndPayingGuest('joan@example.com')
    await linkGuest(payload, guestId, accountId, keepAccountClub)
    const paid = await gemsOf(accountId)
    const refund = (id: string, appUserId: number) => call('POST', '/api/purchases/revenuecat', {
      origin: null,
      headers: { authorization: 'Bearer test-revenuecat-secret' },
      body: { api_version: '1.0', event: { id, type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', app_user_id: String(appUserId), product_id: 'pp_gems_500', transaction_id: 'tx-joan@example.com-gems', environment: 'PRODUCTION' } },
    })
    // RevenueCat may still name the guest it was bought as.
    expect((await refund('joan-refund', guestId)).status).toBe(200)
    expect(await gemsOf(accountId)).toBe(paid! - 550)
    expect((await refund('joan-refund-2', accountId)).status).toBe(200)
    expect(await gemsOf(accountId)).toBe(paid! - 550)
  })

  it('keeps the entitlement that gives more: in force over lapsed, permanent over dated, later over earlier', async () => {
    const { accountId, guestId } = await accountAndPayingGuest('kate@example.com')
    const now = Date.now()
    const day = 24 * 60 * 60 * 1000
    const entitle = (owner: number, entitlement: string, active: boolean, expiresAt: number | null) =>
      payload.create({ collection: 'entitlements', data: { owner, entitlement, active, expiresAt: expiresAt === null ? null : new Date(expiresAt).toISOString(), productId: `p-${entitlement}-${owner}` }, overrideAccess: true })
    await entitle(accountId, 'later', true, now + 10 * day)
    await entitle(guestId, 'later', true, now + 40 * day)
    await entitle(accountId, 'lapsed', true, now - day)
    await entitle(guestId, 'lapsed', true, now + 5 * day)
    await entitle(accountId, 'permanent', true, null)
    await entitle(guestId, 'permanent', true, now + 400 * day)
    await entitle(accountId, 'mine', true, now + 30 * day)
    await entitle(guestId, 'mine', true, now + 3 * day)

    await linkGuest(payload, guestId, accountId, keepAccountClub)
    const held = await payload.find({ collection: 'entitlements', where: { owner: { equals: accountId } }, sort: 'entitlement', overrideAccess: true })
    const byName = Object.fromEntries(held.docs.map(row => [row.entitlement, row.productId]))
    expect(byName).toEqual({ later: `p-later-${guestId}`, lapsed: `p-lapsed-${guestId}`, permanent: `p-permanent-${accountId}`, mine: `p-mine-${accountId}` })
    expect((await payload.count({ collection: 'entitlements', where: { owner: { equals: guestId } }, overrideAccess: true })).totalDocs).toBe(0)
  })

  it('moving a guest to a new account keeps the account\'s answer for a key both have, and moves the rest', async () => {
    const device = await guest()
    const guestId = device.user!.id
    await found(device, T0, 'Keyed Athletic')
    const account = new Session()
    const accountId = await register(account, 'lise@example.com')
    const key = (owner: number, value: string, status: string) => payload.create({ collection: 'idempotency-keys', data: { owner, route: '/game/sync', key: value, status: status as 'done', responseStatus: 200, responseBody: { from: owner } }, overrideAccess: true })
    await key(accountId, 'shared-key', 'done')
    await key(guestId, 'shared-key', 'done')
    await key(guestId, 'guest-only', 'pending')

    const result = await linkGuest(payload, guestId, accountId, keepAccountClub)
    expect(result.outcome).toBe('move')
    const keys = await payload.find({ collection: 'idempotency-keys', where: { and: [{ owner: { equals: accountId } }, { key: { in: ['shared-key', 'guest-only'] } }] }, overrideAccess: true })
    expect(keys.docs.map(row => [row.key, (row.responseBody as { from: number }).from]).sort()).toEqual([['guest-only', guestId], ['shared-key', accountId]])
    expect(await countOf('idempotency-keys', guestId)).toBe(0)
  })
})
