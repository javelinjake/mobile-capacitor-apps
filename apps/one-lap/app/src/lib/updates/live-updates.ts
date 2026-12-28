import { createLiveUpdates } from '@ld/native/live-updates'
import { appMeta } from '../../../app.meta'

/**
 * Live updates (OTA). Off until `capabilities.ota` is on in app.meta.ts (docs/ota.md). `reportAppReady` goes once the
 * first screen is up: a live bundle that never gets there is rolled back on the next launch.
 */
export const { reportAppReady } = createLiveUpdates(Boolean((appMeta.capabilities as { ota?: boolean }).ota))
