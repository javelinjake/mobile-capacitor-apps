import type { PurchaseRecord } from '../../src/purchases/ledger'
import { describe, expect, it } from 'vitest'
import { CARRY_TYPE, decidePurchase, entitlementAfter, sameTransaction, transactionKey, transactionState } from '../../src/purchases/ledger'

const DAY = 24 * 60 * 60 * 1000
const at = (ms: number) => new Date(ms).toISOString()

function row(overrides: Partial<PurchaseRecord>): PurchaseRecord {
  return { eventId: 'e', type: 'NON_RENEWING_PURCHASE', appUserId: '1', transactionId: 'tx', environment: 'PRODUCTION', result: 'applied', ...overrides }
}

const buy = { id: 'buy', type: 'NON_RENEWING_PURCHASE', app_user_id: '1', transaction_id: 'tx' }
const refund = { id: 'refund', type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', app_user_id: '1', transaction_id: 'tx' }
const reversal = { id: 'reversal', type: 'REFUND_REVERSED', app_user_id: '1', transaction_id: 'tx' }

describe('a store transaction', () => {
  it('is kept apart per store and environment, and a missing id is its own transaction', () => {
    expect(transactionKey({ id: 'a', transaction_id: 'tx', environment: 'SANDBOX', store: 'APP_STORE' })).not.toBe(transactionKey({ id: 'a', transaction_id: 'tx', environment: 'PRODUCTION', store: 'APP_STORE' }))
    expect(transactionKey({ id: 'a', transaction_id: null })).toBe('event:a')
    expect(sameTransaction(row({ environment: 'SANDBOX' }), { transaction_id: 'tx', environment: 'PRODUCTION' })).toBe(false)
    expect(sameTransaction(row({ environment: null }), { transaction_id: 'tx' })).toBe(true)
    expect(sameTransaction(row({ payload: { store: 'PLAY_STORE' } }), { transaction_id: 'tx', store: 'APP_STORE' })).toBe(false)
  })

  it('moves unpaid → paid → refunded → paid, and nowhere else', () => {
    const unpaid = transactionState([])
    expect(decidePurchase(buy, unpaid)).toEqual({ kind: 'purchase', owner: '1' })
    expect(decidePurchase(refund, unpaid)).toEqual({ kind: 'none', result: 'not-purchased' })
    expect(decidePurchase(reversal, unpaid)).toEqual({ kind: 'none', result: 'not-refunded' })

    const paid = transactionState([row({ granted: { gems: 100 } })])
    expect(decidePurchase({ ...buy, id: 'buy-2', type: 'INITIAL_PURCHASE' }, paid)).toEqual({ kind: 'none', result: 'already-paid' })
    expect(decidePurchase(refund, paid)).toEqual({ kind: 'refund', owner: '1', granted: { gems: 100 } })
    expect(decidePurchase(reversal, paid)).toEqual({ kind: 'none', result: 'not-refunded' })

    const refunded = transactionState([row({ type: 'CANCELLATION', result: 'refunded' }), row({})])
    expect(decidePurchase(refund, refunded)).toEqual({ kind: 'none', result: 'not-purchased' })
    expect(decidePurchase(buy, refunded)).toEqual({ kind: 'none', result: 'already-paid' })
    expect(decidePurchase(reversal, refunded)).toMatchObject({ kind: 'purchase', owner: '1', reversal: true })
  })

  it('is not paid when its refund arrived first', () => {
    const early = transactionState([row({ type: 'CANCELLATION', result: 'not-purchased' })])
    expect(decidePurchase(buy, early)).toEqual({ kind: 'none', result: 'refunded-first' })
  })

  it('is not paid by a renewal or expiry recorded on it', () => {
    expect(transactionState([row({ type: 'RENEWAL' }), row({ type: 'EXPIRATION' })])).toEqual({ status: 'unpaid' })
  })

  it('is refunded from the account a guest\'s purchase was carried to, by an event for either', () => {
    const carried = transactionState([row({ type: CARRY_TYPE, appUserId: '9', payload: { carriedFrom: '1' } }), row({})])
    expect(decidePurchase(refund, carried)).toMatchObject({ kind: 'refund', owner: '9' })
    expect(decidePurchase({ ...refund, app_user_id: '9' }, carried)).toMatchObject({ kind: 'refund', owner: '9' })
    expect(decidePurchase({ ...refund, app_user_id: '5' }, carried)).toEqual({ kind: 'none', result: 'owner-mismatch' })
  })
})

describe('an entitlement after a late or out-of-order event', () => {
  const now = Date.UTC(2026, 11, 16)

  it('is never shortened by a grant for an earlier period', () => {
    const held = { active: true, expiresAt: at(now + 30 * DAY) }
    expect(entitlementAfter(held, { expiration_at_ms: now + 2 * DAY }, true)).toEqual({ active: true, expiresAt: held.expiresAt })
    expect(entitlementAfter(held, { expiration_at_ms: now + 60 * DAY }, true)).toEqual({ active: true, expiresAt: at(now + 60 * DAY) })
    expect(entitlementAfter({ active: true, expiresAt: null }, { expiration_at_ms: now + DAY }, true)).toEqual({ active: true, expiresAt: null })
  })

  it('is not ended by the expiry of a period a renewal has replaced, or of another product', () => {
    expect(entitlementAfter({ active: true, expiresAt: at(now + 30 * DAY) }, { expiration_at_ms: now }, false)).toBeUndefined()
    expect(entitlementAfter({ active: true, expiresAt: null, productId: 'lifetime' }, { product_id: 'monthly', expiration_at_ms: now }, false)).toBeUndefined()
    expect(entitlementAfter({ active: true, expiresAt: at(now) }, { expiration_at_ms: now }, false)).toEqual({ active: false, expiresAt: at(now) })
    expect(entitlementAfter(undefined, { expiration_at_ms: now }, false)).toEqual({ active: false, expiresAt: at(now) })
  })
})
