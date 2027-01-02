import type { QualityTier } from '@ld/game'
import type { EffectsSetting } from '@ld/react-utils'
import { useSyncExternalStore } from 'react'

/** `auto` starts smooth on capable phones and steps down by itself when frames are missed. */
export type QualitySetting = 'auto' | Exclude<QualityTier, 'smooth'>

/** Settings for this device, not the save: they stay on the phone and are not progress. */
export interface DevicePrefs {
  quality: QualitySetting
  motion: EffectsSetting
  sound: boolean
}

const KEY = 'down-tools-prefs'
const DEFAULTS: DevicePrefs = { quality: 'auto', motion: 'auto', sound: true }
const listeners = new Set<() => void>()

function read(): DevicePrefs {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<DevicePrefs>
    return {
      quality: (['auto', 'still', 'eco', 'standard'] as const).includes(parsed.quality as QualitySetting) ? parsed.quality! : DEFAULTS.quality,
      motion: (['auto', 'on', 'off'] as const).includes(parsed.motion as EffectsSetting) ? parsed.motion! : DEFAULTS.motion,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : DEFAULTS.sound,
    }
  }
  catch {
    return DEFAULTS
  }
}

let current = read()

export function updatePrefs(patch: Partial<DevicePrefs>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  }
  catch {
    // No storage: the setting still applies until the app closes.
  }
  for (const listener of listeners)
    listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getPrefs(): DevicePrefs {
  return current
}

export function usePrefs(): DevicePrefs {
  return useSyncExternalStore(subscribe, () => current, () => current)
}

/**
 * The tier the hole is drawn at. `auto` starts at 60 frames a second and the render loop steps it down when the phone
 * cannot keep up. Reduced motion does not stop the digging (it is the game); it stops the camera being knocked about.
 */
export function startingTier(setting: QualitySetting): QualityTier {
  return setting === 'auto' ? 'standard' : setting
}
