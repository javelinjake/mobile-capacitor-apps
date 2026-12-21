import { createHapticsPreference } from '@ld/native'
import { TAPPABLE } from '@/lib/sound/sound'

/**
 * Vibration: a light tick on every button and a stronger buzz for the moments that matter (`success` for a claim, a
 * goal or a merge, `error` for a miss). On by default; the switch in Settings is kept on this device under
 * `pp-haptics`. The tap tick follows the tap sound: the same buttons, and `data-sound="none"` stays still here too.
 */
export const haptics = createHapticsPreference('pp-haptics', { tappable: TAPPABLE, skip: '[data-sound="none"]' })

export const { buzz, tick, installTapHaptics, useSetting: useHapticsSetting } = haptics
