import { useEffect, useSyncExternalStore } from 'react'

/**
 * Low-effects mode: one switch for old phones and for people who ask for less motion.
 * It is not a second code path. The app root gets a `reduce-effects` class, CSS and a few canvas loops read it, and
 * every feature still works.
 *
 * On when: the person turned it on, OR they left it on "auto" and the device is weak (2 GB of memory or less, or four
 * cores or fewer, both reported by the Android WebView) or the operating system asks for reduced motion.
 */
export type EffectsSetting = 'auto' | 'on' | 'off'

export interface EffectsSignals {
  deviceMemory?: number
  hardwareConcurrency?: number
  prefersReducedMotion?: boolean
}

export const WEAK_DEVICE_MEMORY_GB = 2
export const WEAK_DEVICE_CORES = 4

export function shouldReduceEffects(setting: EffectsSetting, signals: EffectsSignals): boolean {
  if (setting === 'on')
    return true
  if (setting === 'off')
    return false
  return Boolean(signals.prefersReducedMotion)
    || (signals.deviceMemory !== undefined && signals.deviceMemory <= WEAK_DEVICE_MEMORY_GB)
    || (signals.hardwareConcurrency !== undefined && signals.hardwareConcurrency <= WEAK_DEVICE_CORES)
}

function readSignals(): EffectsSignals {
  if (typeof window === 'undefined')
    return {}
  const nav = navigator as Navigator & { deviceMemory?: number }
  return {
    deviceMemory: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
}

function subscribeToMotionPreference(listener: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)')
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** Whether the phone itself asks for less motion, keeping up when it is changed. For an app that goes by that alone. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToMotionPreference, () => Boolean(readSignals().prefersReducedMotion), () => false)
}

/** Mounted instances that want effects reduced. The class stays on while any of them does. */
let reducing = 0

function syncRootClass() {
  document.documentElement.classList.toggle('reduce-effects', reducing > 0)
}

/**
 * Safe to call from many components at once (a root with the person's setting, a game screen on `auto`): the
 * `reduce-effects` class is on while any mounted instance asks for reduced effects, and an instance unmounting
 * never takes it away from another.
 */
export function useReducedEffects(setting: EffectsSetting = 'auto'): boolean {
  const reduced = useSyncExternalStore(
    subscribeToMotionPreference,
    () => shouldReduceEffects(setting, readSignals()),
    () => false,
  )

  useEffect(() => {
    if (!reduced)
      return
    reducing += 1
    syncRootClass()
    return () => {
      reducing -= 1
      syncRootClass()
    }
  }, [reduced])

  return reduced
}
