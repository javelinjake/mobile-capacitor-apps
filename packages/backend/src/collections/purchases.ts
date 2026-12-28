import type { CollectionConfig } from 'payload'
import { adminOnly, nobody } from '../access'
import { ownerScoped } from './owned'

/**
 * What a user is entitled to (a subscription, a pack). Written only by the RevenueCat webhook, readable by its
 * owner so the app can show state without calling RevenueCat.
 */
export const entitlementsCollection: CollectionConfig = {
  slug: 'entitlements',
  admin: { group: 'Purchases', useAsTitle: 'entitlement', defaultColumns: ['owner', 'entitlement', 'active', 'expiresAt'] },
  access: { create: nobody, read: ownerScoped, update: nobody, delete: nobody },
  indexes: [{ fields: ['owner', 'entitlement'], unique: true }],
  fields: [
    { name: 'owner', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'entitlement', type: 'text', required: true, maxLength: 100 },
    { name: 'active', type: 'checkbox', required: true, defaultValue: false },
    { name: 'expiresAt', type: 'date' },
    { name: 'productId', type: 'text' },
    { name: 'store', type: 'text' },
    { name: 'lastEventId', type: 'text' },
  ],
}

/** Every webhook event, kept for support and so a replayed event is applied exactly once. */
export const purchaseEventsCollection: CollectionConfig = {
  slug: 'purchase-events',
  admin: { group: 'Purchases', useAsTitle: 'eventId', defaultColumns: ['eventId', 'type', 'appUserId', 'result', 'createdAt'] },
  access: { create: nobody, read: adminOnly, update: nobody, delete: nobody },
  fields: [
    { name: 'eventId', type: 'text', required: true, unique: true, index: true },
    { name: 'type', type: 'text', required: true },
    { name: 'appUserId', type: 'text', index: true },
    /** The store's transaction, so a refund finds the purchase it undoes. */
    { name: 'transactionId', type: 'text', index: true },
    /** `PRODUCTION` or `SANDBOX` (TestFlight, Play licence testers, App Review). */
    { name: 'environment', type: 'text' },
    /**
     * `applied`, `refunded`, or why nothing was paid: `ignored` (no such user, or nothing to do), `sandbox-refused`
     * (nothing at all was changed), `already-paid` (another event for a transaction paid already), `not-purchased` (a
     * refund of a purchase that was never paid, or was refunded already), `not-refunded` (a reversal of a refund that
     * never happened), `refunded-first` (a payment whose refund arrived before it), `owner-mismatch` (a refund or
     * reversal for a user who does not hold the purchase), `transferred` (restored by another user), or what the app said (`no-club`, `unknown-product`).
     */
    { name: 'result', type: 'text', required: true },
    /** What the app paid for it, as the app wrote it down, so a refund takes back exactly that. */
    { name: 'granted', type: 'json' },
    { name: 'payload', type: 'json' },
  ],
}

/** Every rewarded-ad callback from AdMob, kept for support and so a retried callback is paid exactly once. */
export const adRewardEventsCollection: CollectionConfig = {
  slug: 'ad-reward-events',
  admin: { group: 'Purchases', useAsTitle: 'transactionId', defaultColumns: ['transactionId', 'userId', 'result', 'createdAt'] },
  access: { create: nobody, read: adminOnly, update: nobody, delete: nobody },
  fields: [
    { name: 'transactionId', type: 'text', required: true, unique: true, index: true },
    { name: 'userId', type: 'text', index: true },
    { name: 'customData', type: 'text' },
    { name: 'adUnit', type: 'text' },
    /** `applied`, or why it was not paid (`no-user`, a capped or stale reward). */
    { name: 'result', type: 'text', required: true },
  ],
}
