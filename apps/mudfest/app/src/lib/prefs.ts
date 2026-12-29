import type { EffectsSetting } from '@ld/react-utils'
import { createDevicePrefs, isOneOf, isSwitch } from '@ld/react-utils'

/** `auto` draws at 60 frames a second and drops to 30 by itself when frames are missed. */
export type QualitySetting = 'auto' | 'standard' | 'eco'

/** Settings for this phone. They are not progress, so starting again leaves them alone. */
export const prefs = createDevicePrefs({
  key: 'mudfest-prefs',
  defaults: { sound: true, music: true, motion: 'auto' as EffectsSetting, quality: 'auto' as QualitySetting, stopForSigns: false, lessRain: false },
  allows: {
    sound: isSwitch,
    music: isSwitch,
    motion: isOneOf('auto', 'on', 'off'),
    quality: isOneOf('auto', 'standard', 'eco'),
    stopForSigns: isSwitch,
    lessRain: isSwitch,
  },
})
