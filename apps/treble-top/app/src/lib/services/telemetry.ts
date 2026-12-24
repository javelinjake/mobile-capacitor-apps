import type { LandlordId, MatId } from '@ld/treble-top-core'
import type { OfferedFrom } from '@/lib/places'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The seven things the game counts, all anonymous, all off until allowed in Settings. Each answers one question about
 * the game; none says anything about the player.
 */
export interface GameEvents {
  /** Do people go again after being barred? */
  run_started: { tonight: boolean }
  /** Is any match a wall, and how near did they get? */
  match_lost: { match: number, short: number }
  /** Is any mat always taken, or never? */
  mat_picked: { mat: MatId, from: string }
  /** Is one landlord much harder than the other? */
  landlord_beaten: { landlord: LandlordId }
  /** How many people need the bar? */
  throw_mode: { mode: 'flick' | 'tap' }
  /** Is it being asked at the right time? */
  unlock_seen: { from: OfferedFrom }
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
  storage: createKeyValueStorage('treble-top-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
