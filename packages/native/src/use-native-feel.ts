import type { HapticsPreference } from './haptics-setting'
import { useEffect } from 'react'

/**
 * The app-wide feel of a native app, switched on once at the app root: pressed buttons sink and darken (the
 * `ld-press` styles in the shared motion.css, off under reduced motion) and every tap gets a light tick, unless the
 * player has switched vibration off in Settings. Every app gets it from the template; see docs/mobile-ux.md.
 */
export function useNativeFeel(haptics: Pick<HapticsPreference, 'installTapHaptics'>): void {
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('ld-press')
    const uninstall = haptics.installTapHaptics()
    return () => {
      root.classList.remove('ld-press')
      uninstall()
    }
  }, [haptics])
}
