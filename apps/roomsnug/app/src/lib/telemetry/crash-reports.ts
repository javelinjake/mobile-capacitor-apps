import { isNativePlatform } from '@ld/native'
import { createAppTelemetry } from '@ld/telemetry/app'
import { preferenceStorage } from '@/lib/platform/storage'

/**
 * Crash reports through Sentry, off until the person turns them on in Settings. Needs VITE_SENTRY_DSN (a public key,
 * fine in a VITE_ variable) in a production build; without it Settings shows nothing and no SDK loads.
 */
export const { telemetry, crashReportsAvailable, start: startCrashReports, crashReportsOn, setCrashReports } = createAppTelemetry<Record<string, never>>({
  storage: preferenceStorage,
  sentry: {
    dsn: import.meta.env.VITE_SENTRY_DSN,
    release: import.meta.env.VITE_APP_RELEASE,
    environment: import.meta.env.VITE_APP_ENV,
    native: isNativePlatform(),
    production: import.meta.env.PROD,
  },
})
