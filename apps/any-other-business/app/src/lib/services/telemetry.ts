import type { EndingId, Settings, Side } from '@ld/any-other-business-core'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/**
 * The eight things the game counts, all anonymous, all off until the player says yes. Each answers one question about
 * the council; none says anything about the player.
 */
export interface GameEvents {
  /** Do people stand again? */
  term_started: { term: number }
  /** Where do they stop? */
  month_reached: { month: number }
  /** Which motions are lopsided? */
  motion_decided: { id: string, side: Side }
  /** Is any ending too common? */
  term_ended: { ending: EndingId, months: number }
  /** Which jokes travel? */
  echo_shared: { headline: string }
  /** Do people get as far as the ballot paper? */
  ballot_seen: { term: number }
  /** Does the free part sell it? */
  ballot_bought: { term: number }
  /** Who needs what? */
  setting_changed: { setting: keyof Settings | 'vibration' }
}

/** Without a key for a service, nothing is asked or shown about it and its code never loads. */
export const {
  telemetry,
  analyticsAvailable,
  crashReportsAvailable,
  start: startTelemetry,
  setAnalyticsConsent,
  setCrashReports,
  crashReportsOn,
} = createAppTelemetry<GameEvents>({
  storage: createKeyValueStorage('aob-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
