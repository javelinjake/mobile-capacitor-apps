import { isNativePlatform } from './platform'

export interface LiveUpdates {
  /** `capabilities.ota` is on and the app runs natively. */
  readonly on: boolean
  /** Call once the first screen is up. A live bundle that never gets here is rolled back on the next launch. */
  reportAppReady: () => void
}

/**
 * Live updates (OTA) for an app, given whether `capabilities.ota` is on in its app.meta.ts (docs/ota.md).
 * `@ld/native/updates` (and with it the updater plugin) is loaded only when it is on and the app runs natively.
 */
export function createLiveUpdates(capabilityOn: boolean): LiveUpdates {
  const on = capabilityOn && isNativePlatform()
  return {
    on,
    reportAppReady() {
      if (on)
        void import('./updates').then(({ markAppReady }) => markAppReady())
    },
  }
}
