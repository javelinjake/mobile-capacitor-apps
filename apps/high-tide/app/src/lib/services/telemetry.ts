import type { OfferedFrom } from '@/lib/places'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. `beach` is a beach's id, or
 * `daily`. None says anything about the player.
 */
export interface GameEvents {
  beach_started: { beach: string }
  /** How many scoops do people use? */
  tide_started: { beach: string, scoops: number }
  /** Which beach is a wall, and on which wave? */
  beach_lost: { beach: string, wave: number }
  beach_won: { beach: string, stars: number }
  /** Do people send each other their disasters? */
  clip_shared: { beach: string, stood: boolean }
  buy_seen: { from: OfferedFrom }
  buy_done: { from: OfferedFrom }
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
  storage: createKeyValueStorage('high-tide-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
