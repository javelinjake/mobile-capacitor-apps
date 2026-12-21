import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole app: a light tick on every press (installed by `useNativeFeel` in App.tsx) and ticks that
 * build up through a countdown. On by default; the switch in Settings is kept on this device. Screens vibrate through
 * this, never through `impact` or `notification` directly, so the switch is always respected (docs/mobile-ux.md).
 */
export const haptics = createHapticsPreference('roomsnug-haptics')
