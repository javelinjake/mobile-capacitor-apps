import type { JobId, PersonId } from '@ld/flea-market-core'
import type { OfferedFrom } from '@/lib/places'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about
 * the game; none says anything about the player.
 */
export interface GameEvents {
  /** Does a day go well? */
  day_done: { day: number, sales: number, walked: number }
  /** Is anybody always robbed, or never sold to? */
  haggle_done: { who: PersonId, how: 'first offer' | 'pushed' | 'gone' }
  /** Is any job a long wait? */
  job_done: { job: JobId, day: number }
  /** Do people come back on Sundays? */
  fair_done: { sales: number, walked: number }
  /** Is it being asked at the right time? */
  buy_seen: { from: OfferedFrom }
  buy_done: { from: OfferedFrom }
  finished: { days: number }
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
  storage: createKeyValueStorage('flea-market-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
