import { createHapticsPreference } from '@ld/native'

/** Vibration for the whole game. On by default, with a switch in Settings. Everything vibrates through this. */
export const haptics = createHapticsPreference('mudfest-haptics')
