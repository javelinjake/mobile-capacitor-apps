import type { Pace } from '@ld/one-lap-core'
import { useReducedEffects } from '@ld/react-utils'
import { useSyncExternalStore } from 'react'
import { createDeviceStore } from '@/lib/platform/device-store'

export type View = 'turning' | 'still'
export type Steering = 'sides' | 'slide'

/** How this phone likes to play. Kept on the phone, because an eye or a thumb is not an account. */
export interface Settings {
  /** Null until chosen: the phone's own Reduce Motion decides. */
  view: View | null
  steering: Steering
  pace: Pace
  showsNames: boolean
  hasClearKerbs: boolean
  hasSound: boolean
  sharesCounts: boolean
}

const useStore = createDeviceStore<Settings>('settings', () => ({
  view: null,
  steering: 'sides',
  pace: 'normal',
  showsNames: true,
  hasClearKerbs: false,
  hasSound: true,
  sharesCounts: false,
}))

export const readSettings = useStore.getState
export const changeSettings = (change: Partial<Settings>) => useStore.setState(change)

const MOTION = '(prefers-reduced-motion: reduce)'

function useAsksForLessMotion() {
  return useSyncExternalStore(
    (listener) => {
      const query = globalThis.matchMedia(MOTION)
      query.addEventListener('change', listener)
      return () => query.removeEventListener('change', listener)
    },
    () => globalThis.matchMedia(MOTION).matches,
    () => false,
  )
}

/** The settings, with the view the phone would pick filled in. */
export function useSettings(): Settings & { view: View } {
  const settings = useStore()
  const wantsStill = useAsksForLessMotion()
  return { ...settings, view: settings.view ?? (wantsStill ? 'still' : 'turning') }
}

/** What the settings change at the top of the page. */
export function useComforts() {
  useReducedEffects()
  const { hasClearKerbs } = useStore()
  if (hasClearKerbs)
    document.documentElement.dataset.kerbs = 'clear'
  else
    delete document.documentElement.dataset.kerbs
}
