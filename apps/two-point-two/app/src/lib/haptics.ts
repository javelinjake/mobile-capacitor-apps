import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx), one for each click of the nut, and a
 * knock when it is loose, tight or gone. On by default; “Clicks” in Settings is kept on this device. Everything vibrates
 * through this, never `impact` directly.
 */
export const haptics = createHapticsPreference('two-point-two-haptics')
