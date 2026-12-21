import { createHapticsPreference } from '@ld/native'

/** Where the Vibration switch is kept on this device. */
export const HAPTICS_KEY = 'brick-car-haptics'

/**
 * Vibration for the whole game: a light tick on every press (installed by `useNativeFeel` in App.tsx), and the buzzes
 * below. On by default; the switch in Settings is kept on this device. Everything vibrates through this, never through
 * `impact` or `notification` directly, so the switch is always respected (docs/mobile-ux.md).
 */
export const haptics = createHapticsPreference(HAPTICS_KEY)

/**
 * The switch used to be kept with the other settings (`vibration` in the saved preferences). A player who turned it
 * off there keeps it off: carried over once, the first time the new switch has nothing saved.
 */
export function carryOverVibration(savedVibration: boolean) {
  try {
    if (!savedVibration && localStorage.getItem(HAPTICS_KEY) === null)
      haptics.setOn(false)
  }
  catch {
    // No storage: nothing was saved under the new switch either, and it defaults to on.
  }
}

/** A short buzz, unless the player has turned vibration off. */
export function buzz(strength: 'light' | 'medium' | 'heavy' = 'light') {
  haptics.tick(strength)
}

export function buzzSuccess() {
  haptics.buzz('success')
}
