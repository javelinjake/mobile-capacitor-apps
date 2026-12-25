import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx) and a knock when he doubles or is
 * fed. On by default; "Vibration" in Settings is kept on this device. Everything vibrates through this, never `impact`.
 */
export const haptics = createHapticsPreference('mother-dough-haptics')
