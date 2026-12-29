import type { EffectsSetting } from '@ld/react-utils'
import { createDevicePrefs, isOneOf, isSwitch } from '@ld/react-utils'

/** `auto` draws at 60 frames a second and drops to 30 by itself when frames are missed. */
export type QualitySetting = 'auto' | 'standard' | 'eco'

/** Settings for this phone. They are not progress, so starting again leaves them alone. */
export const prefs = createDevicePrefs({
  key: 'mudfest-prefs',
  defaults: { sound: true, music: true, motion: 'auto' as EffectsSetting, quality: 'auto' as QualitySetting, tired: false, stopForSigns: false, lessRain: false },
  allows: {
    sound: isSwitch,
    music: isSwitch,
    motion: isOneOf('auto', 'on', 'off'),
    quality: isOneOf('auto', 'standard', 'eco'),
    /** This phone could not keep up, so from the next launch the field is drawn a little less sharp. Nobody sets it by hand. */
    tired: isSwitch,
    stopForSigns: isSwitch,
    lessRain: isSwitch,
  },
})
