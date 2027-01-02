import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx) and the buzzes below. On by default;
 * the switch in Settings is kept on this device. Everything vibrates through this, never `impact` directly.
 */
export const haptics = createHapticsPreference('down-tools-haptics')
