import type { ConsentState } from './consent'
import { NO_CONSENT } from './consent'

/** Where product analytics go (PostHog). */
export interface AnalyticsSink {
  capture: (event: string, properties?: Record<string, unknown>) => void
  identify: (userId: string) => void
  reset: () => void
  shutdown: () => void
}

/** Where crashes go (Sentry). */
export interface CrashSink {
  captureError: (error: unknown, context?: Record<string, unknown>) => void
  setUser: (userId: string | null) => void
  shutdown: () => void
}

/** What an `Events` interface must look like: each event maps to its properties, or to `undefined` for none. Accepts interfaces. */
export type EventMap<E> = { [K in keyof E]: Record<string, unknown> | undefined }

export interface TelemetryOptions {
  /** Called only once analytics are agreed to, so the SDK is not even downloaded before that. */
  analytics?: () => Promise<AnalyticsSink>
  crash?: () => Promise<CrashSink>
  consent?: ConsentState
  /**
   * An app that has a lawful basis to collect crash reports without asking (and says so in its privacy policy) can
   * set this. It still stops the moment the person says no.
   */
  crashLegitimateInterest?: boolean
  /**
   * How many events to hold in memory while the person has not yet answered, so a first session that ends before the
   * question is asked is still recorded if they later say yes. They are sent, in order, only on a yes, and thrown away
   * on a no. Nothing is written to disk or sent anywhere before that. The first ones are kept: they are the start of
   * the session, the part that matters most. 0 turns holding off.
   */
  holdUntilDecided?: number
}

const DEFAULT_HOLD = 50

export function analyticsAllowed(consent: ConsentState) {
  return consent.analytics
}

export function crashReportsAllowed(consent: ConsentState, legitimateInterest = false) {
  return consent.crashReports || (legitimateInterest && !consent.decided)
}

/**
 * Typed analytics and crash reporting behind consent. `Events` maps each event name to its properties, so a misspelled
 * event or a wrong property is a compile error, and the list of what the app records is in one place.
 */
export function createTelemetry<Events extends EventMap<Events>>(options: TelemetryOptions = {}) {
  let consent = options.consent ?? NO_CONSENT
  let userId: string | null = null
  let analytics: AnalyticsSink | null = null
  let crash: CrashSink | null = null
  let starting: Promise<void> = Promise.resolve()
  const holdCap = options.holdUntilDecided ?? DEFAULT_HOLD
  let held: { event: string, properties?: Record<string, unknown> }[] = []

  function sync() {
    const wantAnalytics = analyticsAllowed(consent)
    // A no forgets what was held at once. A yes sends it below, once the SDK has started.
    if (consent.decided && !wantAnalytics)
      held = []
    const wantCrash = crashReportsAllowed(consent, options.crashLegitimateInterest)

    starting = starting.then(async () => {
      if (wantAnalytics && !analytics && options.analytics) {
        analytics = await options.analytics()
        if (userId)
          analytics.identify(userId)
      }
      else if (!wantAnalytics && analytics) {
        analytics.reset()
        analytics.shutdown()
        analytics = null
      }
      if (analytics && held.length) {
        const queue = held
        held = []
        for (const { event, properties } of queue)
          analytics.capture(event, properties)
      }

      if (wantCrash && !crash && options.crash) {
        crash = await options.crash()
        crash.setUser(userId)
      }
      else if (!wantCrash && crash) {
        crash.shutdown()
        crash = null
      }
    }).catch(() => {
      // A broken analytics SDK must never break the app.
    })
    return starting
  }

  void sync()

  return {
    /**
     * Records an event. Before the person has answered it is held in memory (see `holdUntilDecided`); once they have
     * said no it is dropped.
     */
    track<K extends keyof Events & string>(event: K, ...properties: Events[K] extends undefined ? [] : [Events[K]]) {
      const props = properties[0] as Record<string, unknown> | undefined
      if (analytics)
        analytics.capture(event, props)
      // Held while unanswered, and while a yes is still downloading the SDK, so nothing is lost or out of order.
      else if (options.analytics && (!consent.decided || analyticsAllowed(consent)) && held.length < holdCap)
        held.push({ event, properties: props })
    },

    captureError(error: unknown, context?: Record<string, unknown>) {
      crash?.captureError(error, context)
    },

    /** Link what is recorded to the signed-in account. Use the account id, never an email address. */
    identify(id: string) {
      userId = id
      analytics?.identify(id)
      crash?.setUser(id)
    },

    /** Call on sign-out, so the next person on this device is not linked to the last. */
    reset() {
      userId = null
      analytics?.reset()
      crash?.setUser(null)
    },

    /** Apply a new choice and resolve once the SDKs have started or stopped. */
    setConsent(next: ConsentState) {
      consent = next
      return sync()
    },

    get consent() {
      return consent
    },

    /** Resolves when any pending start or stop has finished. For tests and shutdown. */
    ready: () => starting,
  }
}

export type Telemetry<Events extends EventMap<Events>> = ReturnType<typeof createTelemetry<Events>>
