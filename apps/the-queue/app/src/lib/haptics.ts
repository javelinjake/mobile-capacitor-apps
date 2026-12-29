import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole game: a light tick on every press (installed in App.tsx), and a heavy one for the stamp. On by
 * default; the switch in Settings is kept on this phone. Everything vibrates through this, never `impact` directly.
 */
export const haptics = createHapticsPreference('the-queue-haptics')
