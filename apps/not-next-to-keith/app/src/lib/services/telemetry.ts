import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about
 * the puzzles; none says anything about the player.
 */
export interface GameEvents {
  /** Which days do people play? */
  wedding_started: { id: string, seats: number }
  /** Is Sunday too hard? */
  wedding_solved: { id: string, seconds: number, hints: number, keithMoves: number }
  /** Where do people give up? */
  wedding_left: { id: string, cluesMet: number }
  /** Which step is unclear? */
  hint_used: { id: string, hint: number }
  /** Does the picture travel? */
  shared: { id: string }
  /** Is it being asked at the right time? */
  remove_ads_seen: { from: string }
  /** What sells it? */
  remove_ads_bought: { from: string }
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
  storage: createKeyValueStorage('keith-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
