import type { Mood } from '@ld/mother-dough-core'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The five things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about
 * the game. None says anything about the player, what a starter is called or where he lives.
 */
export interface GameEvents {
  /** When do people drift off? `day` is how many days old he is. */
  fed: { day: number, state: Mood }
  /** Do people give any away? */
  split_made: { to: 'sent' | 'shelved' }
  /** The number that decides everything. */
  split_opened: { from: 'friend' | 'orphan' }
  /** Is sulking kind enough? */
  revived: { days: number }
  jars_bought: { day: number }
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
  storage: createKeyValueStorage('mother-dough-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
