import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found } from './game-helpers'
import { boot, call, guest } from './harness'

// One store transaction is paid once, however RevenueCat delivers it: together, twice, out of order, or with a
// different event id for the same purchase. Checked against what the player sees (gems), the ledger, the
// entitlement and the audit trail.

const T0 = Date.now()
let payload: Payload

function deliver(user: Session, id: string, type: string, extra: Record<string, unknown> = {}) {
  return call('POST', '/api/purchases/revenuecat', {
    origin: null,
    headers: { authorization: 'Bearer test-revenuecat-secret' },
    body: { api_version: '1.0', event: { id, type, app_user_id: String(user.user!.id), product_id: 'pp_gems_500', store: 'APP_STORE', environment: 'PRODUCTION', ...extra } },
  })
}
function refundOf(user: Session, id: string, transaction: string, extra: Record<string, unknown> = {}) {
  return deliver(user, id, 'CANCELLATION', { cancel_reason: 'CUSTOMER_SUPPORT', transaction_id: transaction, ...extra })
}

const gems = async (session: Session) => ((await act(session, 'sync', {}, { at: T0 })).json as GameResponse).club.state.idle.gems
const ledger = async (session: Session) => (await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: session.user!.id } }, { reason: { in: ['purchase', 'refund'] } }] }, overrideAccess: true, limit: 100 })).docs.map(entry => entry.amount)
async function results(transaction: string) {
  const { docs } = await payload.find({ collection: 'purchase-events', where: { transactionId: { equals: transaction } }, overrideAccess: true, limit: 100 })
  return docs.map(doc => doc.result).sort()
}

async function player() {
  const session = await guest()
  await found(session, T0)
  return session
}

beforeAll(async () => {
  payload = await boot()
})

describe('one purchase, delivered more than once', () => {
  it('pays once when two different events for the same transaction arrive together', async () => {
    const ada = await player()
    const before = await gems(ada)
    const responses = await Promise.all([
      deliver(ada, 'race-a', 'INITIAL_PURCHASE', { transaction_id: 'tx-race' }),
      deliver(ada, 'race-b', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-race' }),
    ])
    expect(responses.map(response => response.status)).toEqual([200, 200])
    expect(await gems(ada)).toBe(before + 550)
    expect(await ledger(ada)).toEqual([550])
    expect(await results('tx-race')).toEqual(['already-paid', 'applied'])
  })

  it('pays once when the same event arrives twice at once', async () => {
    const ada = await player()
    const before = await gems(ada)
    const responses = await Promise.all([1, 2, 3].map(() => deliver(ada, 'race-same', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-same' })))
    expect(responses.map(response => response.status)).toEqual([200, 200, 200])
    expect(responses.filter(response => response.json.duplicate)).toHaveLength(2)
    expect(await gems(ada)).toBe(before + 550)
    expect(await results('tx-same')).toEqual(['applied'])
  })

  it('pays nothing for a later event about a transaction already paid, or for its renewal', async () => {
    const ada = await player()
    const before = await gems(ada)
    await deliver(ada, 'late-1', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-late' })
    await deliver(ada, 'late-2', 'INITIAL_PURCHASE', { transaction_id: 'tx-late' })
    await deliver(ada, 'late-3', 'RENEWAL', { transaction_id: 'tx-late' })
    expect(await gems(ada)).toBe(before + 550)
    expect(await ledger(ada)).toEqual([550])
  })

  it('takes a refund back once when two refunds race, and pays again only on a reversal', async () => {
    const ada = await player()
    const before = await gems(ada)
    await deliver(ada, 'rr-buy', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-rr' })
    await Promise.all([refundOf(ada, 'rr-refund-1', 'tx-rr'), refundOf(ada, 'rr-refund-2', 'tx-rr')])
    expect(await gems(ada)).toBe(before)
    expect((await ledger(ada)).sort((a, b) => a - b)).toEqual([-550, 550])
    await Promise.all([deliver(ada, 'rr-rev-1', 'REFUND_REVERSED', { transaction_id: 'tx-rr' }), deliver(ada, 'rr-rev-2', 'REFUND_REVERSED', { transaction_id: 'tx-rr' })])
    expect(await gems(ada)).toBe(before + 550)
    expect(await results('tx-rr')).toEqual(['applied', 'applied', 'not-purchased', 'not-refunded', 'refunded'])
  })

  it('does not pay a purchase whose refund arrived before it', async () => {
    const ada = await player()
    const before = await gems(ada)
    await refundOf(ada, 'early-refund', 'tx-early')
    await deliver(ada, 'early-buy', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-early' })
    expect(await gems(ada)).toBe(before)
    expect(await results('tx-early')).toEqual(['not-purchased', 'refunded-first'])
  })

  it('never refunds from a club the refund does not speak for', async () => {
    const ada = await player()
    const bea = await player()
    await deliver(ada, 'own-buy', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-own' })
    const adaGems = await gems(ada)
    const beaGems = await gems(bea)
    await refundOf(bea, 'own-refund', 'tx-own')
    expect(await gems(ada)).toBe(adaGems)
    expect(await gems(bea)).toBe(beaGems)
    expect(await results('tx-own')).toEqual(['applied', 'owner-mismatch'])
  })

  it('leaves gems in the club they were paid into when somebody else restores, and never refunds from the other', async () => {
    const ada = await player()
    const bea = await player()
    const before = await gems(bea)
    await deliver(ada, 'moved-buy', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-moved', entitlement_ids: ['gems'] })
    const adaGems = await gems(ada)
    await deliver(ada, 'moved-transfer', 'TRANSFER', { transferred_from: [String(ada.user!.id)], transferred_to: [String(bea.user!.id)] })
    await refundOf(bea, 'moved-refund', 'tx-moved', { entitlement_ids: ['gems'] })
    expect(await gems(ada)).toBe(adaGems)
    expect(await gems(bea)).toBe(before)
    expect(await results('tx-moved')).toEqual(['applied', 'owner-mismatch'])
  })

  it('keeps a sandbox transaction apart from a production one with the same id', async () => {
    const ada = await player()
    const before = await gems(ada)
    await deliver(ada, 'env-sandbox', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-env', environment: 'SANDBOX' })
    await deliver(ada, 'env-production', 'NON_RENEWING_PURCHASE', { transaction_id: 'tx-env' })
    expect(await gems(ada)).toBe(before + 1100)
    // A sandbox refund takes back the sandbox purchase only.
    await refundOf(ada, 'env-sandbox-refund', 'tx-env', { environment: 'SANDBOX' })
    await refundOf(ada, 'env-sandbox-refund-2', 'tx-env', { environment: 'SANDBOX' })
    expect(await gems(ada)).toBe(before + 550)
  })
})

describe('entitlements', () => {
  const pass = (user: Session, id: string, type: string, expiresAt: number) =>
    deliver(user, id, type, { product_id: 'club_pass_monthly', entitlement_ids: ['club_pass'], expiration_at_ms: expiresAt, transaction_id: `${id}-tx` })
  const entitlement = async (user: Session) => (await payload.find({ collection: 'entitlements', where: { owner: { equals: user.user!.id } }, overrideAccess: true })).docs[0]

  it('is not ended by a late expiry of a period a renewal replaced, nor shortened by a late purchase', async () => {
    const ada = await player()
    const month = 30 * 24 * 60 * 60 * 1000
    await pass(ada, 'ent-buy', 'INITIAL_PURCHASE', T0 + month)
    await pass(ada, 'ent-renew', 'RENEWAL', T0 + 2 * month)
    await pass(ada, 'ent-late-expiry', 'EXPIRATION', T0 + month)
    expect(await entitlement(ada)).toMatchObject({ active: true, expiresAt: new Date(T0 + 2 * month).toISOString() })
    await pass(ada, 'ent-late-buy', 'INITIAL_PURCHASE', T0 + month)
    expect((await entitlement(ada)).expiresAt).toBe(new Date(T0 + 2 * month).toISOString())
    await pass(ada, 'ent-expiry', 'EXPIRATION', T0 + 2 * month)
    expect((await entitlement(ada)).active).toBe(false)
  })
})
