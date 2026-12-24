import type { OfferedFrom } from '@/lib/places'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about the
 * days; none says anything about the player.
 */
export interface GameEvents {
  /** Do people retry after a blackout? */
  day_started: { day: string, attempt: number }
  /** Is any day a wall? */
  day_finished: { day: string, lights: number, blackouts: number }
  /** Where does it get dull? */
  day_left: { day: string, second: number }
  /** Is the panic landing where it should? */
  first_blackout: { day: string, second: number }
  /** Does the picture travel? */
  daily_shared: { lights: number }
  /** Is it being asked at the right time? */
  unlock_seen: { from: OfferedFrom }
  /** Which day sells it? */
  unlock_bought: { from: OfferedFrom }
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
  storage: createKeyValueStorage('half-time-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
