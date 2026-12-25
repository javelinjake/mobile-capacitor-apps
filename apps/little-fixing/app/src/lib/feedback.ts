import { createHapticsPreference } from '@ld/native'

/** Vibration for the whole game. On by default, with a switch on the Controls page. */
export const haptics = createHapticsPreference('lf-haptics')
