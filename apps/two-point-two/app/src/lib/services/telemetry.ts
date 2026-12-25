import type { Job } from '@ld/two-point-two-core'
import { createKeyValueStorage, isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'

/** The five things the game counts, all anonymous, all off until allowed in Settings. None says anything about the player. */
export interface GameEvents {
  /** How quick is a good player, and which job takes the time? In thousandths of a second. */
  stop_finished: { kind: 'practice' | 'daily', time: number } & Record<Job, number>
  /** Is the green too hard to wait for? */
  wheel_lost: { kind: 'practice' | 'daily', early: number }
  /** How many goes in a row do people have? Sent when they stop. */
  practice_run: { goes: number }
  /** Do people send good times, lost wheels, or both? */
  daily_shared: { wheel: 'on' | 'lost', time?: number }
  /** When do people pay? */
  ads_removed: { goes: number }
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
  storage: createKeyValueStorage('two-point-two-choices'),
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
