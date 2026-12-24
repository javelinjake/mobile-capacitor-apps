import type { DogId, ProductId } from '@ld/thatll-do-core'
import type { OfferedFrom } from '@/lib/places'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about the
 * fields; none says anything about the player.
 */
export interface GameEvents {
  field_started: { field: number, sheep: number, again: boolean }
  /** Is any field a wall? */
  field_done: { field: number, stars: number, lost: number, seconds: number }
  /** How many are still out when people call it a day? */
  thatll_do: { field: number, out: number }
  neighbour_used: { field: number, strays: number, how: 'bought' | 'free' | 'ad' | 'no-ad-loaded' }
  trial_done: { go: number, lost: number }
  buy_seen: { product: ProductId, from: OfferedFrom | DogId }
  buy_done: { product: ProductId, from: OfferedFrom | DogId }
}

/** Without a key for a service, Settings shows nothing for it and its code never loads. */
export const {
  telemetry,
  analyticsAvailable,
  crashReportsAvailable,
  start: startTelemetry,
  setAnalyticsConsent,
  setCrashReports,
  crashReportsOn,
} = createAppTelemetry<GameEvents>({
  storage: createKeyValueStorage('thatll-do-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
