import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx), and a thump when a motion is
 * stamped. On by default; the tick box in Settings is kept on this device. Everything vibrates through this, never
 * `impact` directly.
 */
export const haptics = createHapticsPreference('aob-haptics')
