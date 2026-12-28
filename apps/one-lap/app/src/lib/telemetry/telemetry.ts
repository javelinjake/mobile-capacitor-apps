import type { CountedEvents } from './counts'
import { isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'
import { preferenceStorage } from '@/lib/platform/storage'

/** Crash reports and the six counts, each off until allowed in Settings. Without a key for one, Settings has nothing to show and its code never loads. */
export const {
  telemetry,
  analyticsAvailable,
  crashReportsAvailable,
  start: startTelemetry,
  setAnalyticsConsent,
  setCrashReports,
  crashReportsOn,
} = createAppTelemetry<CountedEvents>({
  storage: preferenceStorage,
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
  posthog: { key: import.meta.env.VITE_POSTHOG_KEY },
})
