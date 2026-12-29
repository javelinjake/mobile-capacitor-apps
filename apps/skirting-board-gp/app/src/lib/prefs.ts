import type { QualityTier } from '@ld/game'
import type { EffectsSetting } from '@ld/react-utils'
import { createDevicePrefs, isOneOf, isSwitch } from '@ld/react-utils'

/** `auto` starts smooth on capable phones and steps down by itself when frames are missed. */
export type QualitySetting = 'auto' | Exclude<QualityTier, 'smooth'>

/** Settings for this device, not the save: they stay on the phone and are not progress. */
export const prefs = createDevicePrefs({
  key: 'sbgp-prefs',
  defaults: { quality: 'auto' as QualitySetting, motion: 'auto' as EffectsSetting, sound: true },
  allows: { quality: isOneOf('auto', 'still', 'eco', 'standard'), motion: isOneOf('auto', 'on', 'off'), sound: isSwitch },
})

/**
 * The tier the race draws at. `auto` starts at 60 frames a second and the render loop steps it down when the phone
 * cannot keep up. Reduced motion does not stop the cars (they are the game); it cuts reveals and camera moves instead.
 */
export function startingTier(setting: QualitySetting): QualityTier {
  return setting === 'auto' ? 'standard' : setting
}
