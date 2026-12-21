import type { CollectionConfig } from 'payload'
import { ownedCollection } from '../collections/owned'

export const NOTIFICATION_PREFS_SLUG = 'notification-prefs'
export const NOTIFICATION_LOG_SLUG = 'notification-log'

/**
 * One person's notification settings: which types they switched off, their quiet hours and their time zone. At most
 * one row each, written only by `/actions/notifications/update`; no row means the defaults. Owned, so account
 * deletion and export include it.
 */
export function notificationPrefsCollection(defaultTimeZone: string): CollectionConfig {
  return ownedCollection({
    slug: NOTIFICATION_PREFS_SLUG,
    writes: 'server',
    admin: { group: 'Accounts', defaultColumns: ['owner', 'timeZone', 'quietStart', 'quietEnd', 'updatedAt'] },
    indexes: [{ fields: ['owner'], unique: true }],
    fields: [
      { name: 'disabledTypes', type: 'json', admin: { description: 'Types switched off, e.g. ["reminder"].' } },
      // 'HH:MM' local time. Both empty: no quiet hours.
      { name: 'quietStart', type: 'text', maxLength: 5 },
      { name: 'quietEnd', type: 'text', maxLength: 5 },
      { name: 'timeZone', type: 'text', maxLength: 100, required: true, defaultValue: defaultTimeZone },
    ],
  })
}

/**
 * Every server notification decided for a person: what, its once-only key, when, their local day (for the daily cap)
 * and what happened. Owned by the recipient; written only by `notifyUser`. Unique on (owner, key), so a message
 * with the same key is never sent twice, even by two servers at once.
 */
export const notificationLogCollection: CollectionConfig = ownedCollection({
  slug: NOTIFICATION_LOG_SLUG,
  writes: 'server',
  admin: { group: 'Accounts', defaultColumns: ['owner', 'type', 'key', 'sentAt', 'outcome'] },
  indexes: [{ fields: ['owner', 'key'], unique: true }, { fields: ['owner', 'dayKey'] }],
  fields: [
    { name: 'type', type: 'text', required: true, maxLength: 100 },
    { name: 'key', type: 'text', required: true, maxLength: 200 },
    { name: 'sentAt', type: 'date', required: true },
    { name: 'dayKey', type: 'text', required: true, maxLength: 10 },
    // `sending` until the push returns; `no-device` when they have no phone registered.
    { name: 'outcome', type: 'select', required: true, options: ['sending', 'sent', 'no-device', 'failed'] },
  ],
})
