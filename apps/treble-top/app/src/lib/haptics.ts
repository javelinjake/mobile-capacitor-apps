import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx) and a knock as each dart lands. On by
 * default; "Shake on a hit" in Settings is kept on this device. Everything vibrates through this, never `impact` directly.
 */
export const haptics = createHapticsPreference('treble-top-haptics')
