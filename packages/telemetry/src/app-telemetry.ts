import type { ConsentState } from './consent'
import type { EventMap } from './telemetry'
import { postHogSink, sentrySink } from './browser'
import { loadConsent, saveConsent } from './consent'
import { createTelemetry } from './telemetry'

export interface AppTelemetryOptions {
  /** Where the choices are kept: the app's non-secret preferences. */
  storage: {
    get: (key: string) => Promise<string | null>
    set: (key: string, value: string) => Promise<void>
  }
  /** Crash reports, offered only with a DSN (public, fine in a `VITE_` variable) in a production build. */
  sentry?: { dsn?: string, release: string, environment: string, native?: boolean, production: boolean }
  /** Usage analytics, offered only with a PostHog project key (public). */
  posthog?: { key?: string, host?: string }
}

/**
 * An app's telemetry with its Settings switches: crash reports (Sentry) and usage analytics (PostHog), each a separate
 * choice and each off until the person turns it on. Without its key, a service is not offered: Settings shows nothing
 * for it and its SDK never loads. SDKs are downloaded only after consent. Release names are `version+build`, matching
 * the source maps config-vite uploads.
 */
export function createAppTelemetry<Events extends EventMap<Events>>(options: AppTelemetryOptions) {
  const dsn = options.sentry?.dsn?.trim()
  const postHogKey = options.posthog?.key?.trim()
  const crashReportsAvailable = Boolean(dsn) && Boolean(options.sentry?.production)
  const analyticsAvailable = Boolean(postHogKey)

  const telemetry = createTelemetry<Events>({
    analytics: analyticsAvailable ? postHogSink({ key: postHogKey!, host: options.posthog?.host }) : undefined,
    crash: crashReportsAvailable && options.sentry
      ? sentrySink({ dsn: dsn!, release: options.sentry.release, environment: options.sentry.environment, native: options.sentry.native })
      : undefined,
  })

  async function choose(change: Partial<ConsentState>) {
    const next: ConsentState = { ...telemetry.consent, ...change, decided: true }
    await saveConsent(options.storage, next)
    await telemetry.setConsent(next)
  }

  return {
    telemetry,
    crashReportsAvailable,
    analyticsAvailable,
    /** Applies the saved choices at launch. */
    async start() {
      if (crashReportsAvailable || analyticsAvailable)
        await telemetry.setConsent(await loadConsent(options.storage))
    },
    crashReportsOn: () => telemetry.consent.crashReports,
    setCrashReports: (crashReports: boolean) => choose({ crashReports }),
    setAnalyticsConsent: (analytics: boolean) => choose({ analytics }),
  }
}
