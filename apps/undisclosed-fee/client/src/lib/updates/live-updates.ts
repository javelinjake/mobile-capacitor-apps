import type { LiveUpdates } from '@ld/native/live-updates'
import { createLiveUpdates } from '@ld/native/live-updates'
import { appMeta } from '../../config/client'

/**
 * Live updates (OTA). Off until `capabilities.ota` is on in the app's app.meta.ts (docs/ota.md). `reportAppReady` goes
 * once the first screen is up: a live bundle that never gets there is rolled back on the next launch. Made on first
 * use, because each sport's app passes its meta to `startClient` after modules load.
 */
let updates: LiveUpdates | null = null

function liveUpdates(): LiveUpdates {
  updates ??= createLiveUpdates(Boolean(appMeta().capabilities.ota))
  return updates
}

export const liveUpdatesOn = () => liveUpdates().on
export const reportAppReady = () => liveUpdates().reportAppReady()
