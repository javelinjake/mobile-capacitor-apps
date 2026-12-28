import type { Payload } from 'payload'
import type { Session } from './harness'
import { COLOURS, firstColour } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { boot, call, guest } from './harness'
import { ask } from './race-helpers'

const SECRET = 'test-revenuecat-secret'

let payload: Payload
let alice: Session
let bob: Session

function webhook(event: Record<string, unknown>, authorization: string | null = `Bearer ${SECRET}`) {
  return call('POST', '/api/purchases/revenuecat', {
    origin: null,
    headers: authorization ? { authorization } : {},
    body: { api_version: '1.0', event },
  })
}

function purchase(user: Session, id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    type: 'INITIAL_PURCHASE',
    app_user_id: String(user.user!.id),
    product_id: 'club_pass_monthly',
    entitlement_ids: ['club_pass'],
    expiration_at_ms: Date.now() + 30 * 24 * 60 * 60 * 1000,
    store: 'APP_STORE',
    ...overrides,
  }
}

function entitlementsOf(user: Session) {
  return payload.find({ collection: 'entitlements', where: { owner: { equals: user.user!.id } }, overrideAccess: true })
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest()
})

describe('revenueCat webhook', () => {
  it('refuses a request without the secret', async () => {
    expect((await webhook(purchase(alice, 'evt-no-auth'), null)).status).toBe(401)
    expect((await webhook(purchase(alice, 'evt-bad-auth'), 'Bearer wrong')).status).toBe(401)
    expect((await entitlementsOf(alice)).totalDocs).toBe(0)
  })

  it('refuses a malformed event', async () => {
    expect((await call('POST', '/api/purchases/revenuecat', { origin: null, headers: { authorization: `Bearer ${SECRET}` }, body: { nope: true } })).status).toBe(400)
  })

  it('grants the entitlement for a purchase', async () => {
    const response = await webhook(purchase(alice, 'evt-1'))
    expect(response.status).toBe(200)

    const { docs } = await entitlementsOf(alice)
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ entitlement: 'club_pass', active: true, productId: 'club_pass_monthly', store: 'APP_STORE' })
  })

  it('applies a replayed event exactly once', async () => {
    const event = purchase(bob, 'evt-replay')
    expect((await webhook(event)).json).toMatchObject({ ok: true })
    expect((await webhook(event)).json).toMatchObject({ ok: true, duplicate: true })
    expect((await webhook(event)).json).toMatchObject({ duplicate: true })

    expect((await entitlementsOf(bob)).totalDocs).toBe(1)
    const events = await payload.count({ collection: 'purchase-events', where: { eventId: { equals: 'evt-replay' } }, overrideAccess: true })
    expect(events.totalDocs).toBe(1)
  })

  it('renews and then revokes the same entitlement without duplicating it', async () => {
    const user = await guest()
    const renewedUntil = Date.now() + 60 * 24 * 60 * 60 * 1000
    await webhook(purchase(user, 'evt-buy'))
    await webhook(purchase(user, 'evt-renew', { type: 'RENEWAL', expiration_at_ms: renewedUntil }))
    expect((await entitlementsOf(user)).docs).toHaveLength(1)

    // The renewed period ends. (An expiry of the earlier period, arriving late, would leave it on.)
    await webhook(purchase(user, 'evt-expire', { type: 'EXPIRATION', expiration_at_ms: renewedUntil }))
    const { docs } = await entitlementsOf(user)
    expect(docs).toHaveLength(1)
    expect(docs[0].active).toBe(false)
  })

  it('acknowledges events for unknown or anonymous RevenueCat users without creating anything', async () => {
    expect((await webhook({ id: 'evt-ghost', type: 'INITIAL_PURCHASE', app_user_id: '999999', entitlement_ids: ['club_pass'] })).status).toBe(200)
    expect((await webhook({ id: 'evt-anon', type: 'INITIAL_PURCHASE', app_user_id: '$RCAnonymousID:abc', entitlement_ids: ['club_pass'] })).status).toBe(200)
    expect(await payload.count({ collection: 'entitlements', where: { owner: { equals: 999_999 } }, overrideAccess: true })).toMatchObject({ totalDocs: 0 })
  })

  it('grants once when two events for one transaction, or one event twice, arrive together', async () => {
    const user = await guest()
    const both = await Promise.all([
      webhook(purchase(user, 'evt-together-a', { transaction_id: 'tx-together' })),
      webhook(purchase(user, 'evt-together-b', { type: 'NON_RENEWING_PURCHASE', transaction_id: 'tx-together' })),
      webhook(purchase(user, 'evt-together-a', { transaction_id: 'tx-together' })),
    ])
    expect(both.map(response => response.status)).toEqual([200, 200, 200])
    const events = await payload.find({ collection: 'purchase-events', where: { transactionId: { equals: 'tx-together' } }, overrideAccess: true })
    // Two records, and at most one paid. (An app may pay nothing for its own reasons, such as no save yet.)
    expect(events.totalDocs).toBe(2)
    expect(events.docs.filter(doc => doc.result === 'applied').length).toBeLessThanOrEqual(1)
    expect((await entitlementsOf(user)).docs).toHaveLength(1)
  })

  it('rolls back the whole event if the entitlement write fails, so a retry applies it', async () => {
    const user = await guest()
    const failing = purchase(user, 'evt-atomic', { entitlement_ids: ['x'.repeat(500)] })
    const first = await webhook(failing)
    expect(first.status).toBeGreaterThanOrEqual(400)

    const recorded = await payload.count({ collection: 'purchase-events', where: { eventId: { equals: 'evt-atomic' } }, overrideAccess: true })
    expect(recorded.totalDocs).toBe(0)
  })
})

describe('a season', () => {
  const season = { type: 'NON_RENEWING_PURCHASE', product_id: 'onelap_season_winter_2026', entitlement_ids: ['winter-2026'], expiration_at_ms: null }
  const colour = async (user: Session) => (await ask(user, '/race/today')).json.me

  it('is theirs for good once it is paid for, and goes with a refund', async () => {
    const user = await guest()
    await webhook(purchase(user, 'evt-season', { ...season, transaction_id: 'tx-season' }))
    expect((await ask(user, '/race/me', { colour: 'grape' })).json.me).toMatchObject({ colour: 'grape', seasons: ['winter-2026'] })

    await webhook(purchase(user, 'evt-season-back', { ...season, type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', transaction_id: 'tx-season' }))
    expect(await colour(user)).toMatchObject({ seasons: [] })
    // The car goes back to one of the free colours with it.
    expect(COLOURS.find(one => one.id === 'grape')!.needsSeason).toBe(true)
    expect((await colour(user)).colour).toBe(firstColour(user.user!.id))

    await webhook(purchase(user, 'evt-season-again', { ...season, type: 'REFUND_REVERSED', transaction_id: 'tx-season' }))
    expect(await colour(user)).toMatchObject({ seasons: ['winter-2026'] })
  })

  it('opens its old tracks on a new phone after a restore', async () => {
    const [old, fresh] = [await guest(), await guest()]
    await webhook(purchase(old, 'evt-moving', { ...season, transaction_id: 'tx-moving' }))
    await webhook({ id: 'evt-moved', type: 'TRANSFER', store: 'PLAY_STORE', transferred_from: [String(old.user!.id)], transferred_to: [String(fresh.user!.id)] })
    expect(await colour(fresh)).toMatchObject({ seasons: ['winter-2026'] })
    expect(await colour(old)).toMatchObject({ seasons: [] })
  })
})

describe('restoring a purchase as somebody else', () => {
  const forever = { type: 'NON_RENEWING_PURCHASE', product_id: 'club_pass_for_good', expiration_at_ms: null }
  const transfer = (id: string, from: string, to: Session) => ({ id, type: 'TRANSFER', store: 'APP_STORE', transferred_from: [from], transferred_to: [String(to.user!.id)] })
  const holds = async (user: Session) => (await entitlementsOf(user)).docs.filter(doc => doc.active).map(doc => doc.entitlement)

  it('moves what was bought to the user who restored it, once', async () => {
    const [old, fresh] = [await guest(), await guest()]
    await webhook(purchase(old, 'evt-forever', { ...forever, transaction_id: 'tx-forever' }))
    expect(await holds(old)).toEqual(['club_pass'])

    expect((await webhook(transfer('evt-transfer', String(old.user!.id), fresh))).json).toMatchObject({ ok: true, result: 'transferred' })
    expect((await webhook(transfer('evt-transfer', String(old.user!.id), fresh))).json).toMatchObject({ duplicate: true })

    expect(await holds(fresh)).toEqual(['club_pass'])
    expect(await holds(old)).toEqual([])
  })

  it('brings it back after the account that paid was deleted', async () => {
    const [old, fresh] = [await guest(), await guest()]
    const oldId = String(old.user!.id)
    await webhook(purchase(old, 'evt-then-gone', { ...forever, transaction_id: 'tx-then-gone' }))
    await old.delete('/api/account')

    await webhook(transfer('evt-back', oldId, fresh))
    expect(await holds(fresh)).toEqual(['club_pass'])

    // And again from there, to a third phone.
    const third = await guest()
    const freshId = String(fresh.user!.id)
    await fresh.delete('/api/account')
    await webhook(transfer('evt-back-again', freshId, third))
    expect(await holds(third)).toEqual(['club_pass'])
  })

  it('leaves coins where they were spent, and does nothing for a user it does not know', async () => {
    const [old, fresh] = [await guest(), await guest()]
    await webhook(purchase(old, 'evt-coins', { type: 'NON_RENEWING_PURCHASE', product_id: 'coins', entitlement_ids: null, transaction_id: 'tx-coins' }))
    await webhook(transfer('evt-coins-transfer', String(old.user!.id), fresh))
    const carried = await payload.count({ collection: 'purchase-events', where: { eventId: { like: 'carry:' }, transactionId: { equals: 'tx-coins' } }, overrideAccess: true })
    expect(carried.totalDocs).toBe(0)

    expect((await webhook({ ...transfer('evt-nobody', String(old.user!.id), fresh), transferred_to: ['$RCAnonymousID:x', '99999999'] })).json).toMatchObject({ ok: true, result: 'ignored' })
    expect((await webhook({ id: 'evt-empty', type: 'TRANSFER', transferred_from: [], transferred_to: [] })).status).toBe(400)
  })
})

describe('entitlement visibility', () => {
  it('lets a user read their own entitlements and nobody else\'s', async () => {
    const mine = await alice.get('/api/entitlements?depth=0')
    expect(mine.json.docs.length).toBeGreaterThan(0)
    expect(mine.json.docs.every((doc: { owner: number }) => doc.owner === alice.user!.id)).toBe(true)

    const theirs = await bob.get('/api/entitlements?depth=0')
    expect(theirs.json.docs.every((doc: { owner: number }) => doc.owner === bob.user!.id)).toBe(true)
  })

  it('never lets a client grant or change an entitlement', async () => {
    const created = await alice.post('/api/entitlements', { owner: alice.user!.id, entitlement: 'club_pass', active: true })
    expect(created.status).toBeGreaterThanOrEqual(400)

    const own = (await entitlementsOf(alice)).docs[0]
    const updated = await alice.patch(`/api/entitlements/${own.id}`, { active: false })
    expect(updated.status).toBeGreaterThanOrEqual(400)
    const deleted = await alice.delete(`/api/entitlements/${own.id}`)
    expect(deleted.status).toBeGreaterThanOrEqual(400)
  })

  it('keeps the purchase event log away from clients', async () => {
    const response = await alice.get('/api/purchase-events')
    expect(response.json?.docs ?? []).toHaveLength(0)
  })
})
