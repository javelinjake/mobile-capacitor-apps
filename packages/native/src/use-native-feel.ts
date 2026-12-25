import type { HapticsPreference } from './haptics-setting'
import { useEffect } from 'react'
import { guardHeldControls } from './held-controls'

/**
 * The app-wide feel of a native app, switched on once at the app root: pressed buttons sink and darken (the
 * `ld-press` styles in the shared motion.css, off under reduced motion) and every tap gets a light tick, unless the
 * player has switched vibration off in Settings. A control marked `data-hold` is never taken for a long press, so holding
 * it does not buzz a second time. Every app gets it from the template; see docs/mobile-ux.md.
 */
export function useNativeFeel(haptics: Pick<HapticsPreference, 'installTapHaptics'>): void {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('ld-press')
    const uninstall = haptics.installTapHaptics()
    const letGo = guardHeldControls()
    return () => {
      root.classList.remove('ld-press')
      uninstall()
      letGo()
    }
  }, [haptics])
}
