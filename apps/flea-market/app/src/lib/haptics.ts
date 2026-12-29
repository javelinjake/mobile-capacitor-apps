import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx), a knock when two things go together,
 * and a buzz for a sale. On by default; “Buzz” in Settings is kept on this device. Everything vibrates through this,
 * never `impact` directly.
 */
export const haptics = createHapticsPreference('flea-market-haptics')
