import type { Endpoint } from 'payload'
import type { NotificationSettings } from './prefs'
import { defineAction } from '../actions'
import { loadPrefs, readPrefsPatch, savePrefs } from './prefs'

/**
 * `POST /api/actions/notifications/prefs`: the signed-in person's notification settings with the defaults filled in,
 * and every type the app sends (for the switches in Settings). A read, so a POST only to stay an action.
 *
 * `POST /api/actions/notifications/update` `{ disabledTypes?, quietHours?: { start, end } | null, timeZone? }`:
 * changes what is given and answers the settings as `prefs` does. Types must be the app's, times 'HH:MM', the zone
 * one `Intl` knows. Setting the same values twice changes nothing, so no Idempotency-Key is needed.
 */
export function notificationEndpoints(settings: NotificationSettings): Endpoint[] {
  return [
    defineAction({
      path: '/actions/notifications/prefs',
      idempotent: false,
      rateLimit: { limit: 60, windowMs: 60_000 },
      handler: async ({ req, payload, user }) => ({ body: await loadPrefs(payload, user.id, settings, req) }),
    }),
    defineAction({
      path: '/actions/notifications/update',
      idempotent: false,
      rateLimit: { limit: 30, windowMs: 60_000 },
      handler: async ({ req, payload, user, body }) => ({ body: await savePrefs(payload, user.id, readPrefsPatch(body, settings), settings, req) }),
    }),
  ]
}
