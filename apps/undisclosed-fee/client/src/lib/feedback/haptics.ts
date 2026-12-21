import { createHapticsPreference } from '@ld/native'

/**
 * Vibration for the whole app: a light tick on every press, a building buzz over the last ten seconds of a question,
 * and a thump when a signing lands. On by default; the switch in Settings is kept on this device.
 */
export const haptics = createHapticsPreference('uf-haptics')
