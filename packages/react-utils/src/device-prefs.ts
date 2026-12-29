import { useSyncExternalStore } from 'react'

export interface DevicePrefsOptions<Prefs extends object> {
  /** The `localStorage` key, the app's own. */
  key: string
  defaults: Prefs
  /** Whether a saved value is still one the setting can have. Anything else goes back to its default. */
  allows: { [Key in keyof Prefs]: (value: unknown) => boolean }
}

export interface DevicePrefs<Prefs extends object> {
  get: () => Prefs
  update: (patch: Partial<Prefs>) => void
  /** The settings, live, in a component. */
  use: () => Prefs
  /** Called after every change. Returns a function that stops it. */
  subscribe: (listener: () => void) => () => void
}

/**
 * Settings that belong to this device rather than to the player's progress: sound, motion, drawing quality. They are read at
 * once, so the first frame is already right, and still work for the session where nothing can be stored.
 */
export function createDevicePrefs<Prefs extends object>({ key, defaults, allows }: DevicePrefsOptions<Prefs>): DevicePrefs<Prefs> {
  const listeners = new Set<() => void>()
  let current = read()

  function read(): Prefs {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Prefs>
      const names = Object.keys(defaults) as (keyof Prefs)[]
      return Object.fromEntries(names.map(name => [name, allows[name](saved[name]) ? saved[name] : defaults[name]])) as Prefs
    }
    catch {
      return defaults
    }
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
  const get = () => current

  return {
    get,
    subscribe,
    use: () => useSyncExternalStore(subscribe, get, get),
    update(patch) {
      current = { ...current, ...patch }
      try {
        localStorage.setItem(key, JSON.stringify(current))
      }
      catch {
        // No storage: the setting still applies until the app closes.
      }
      for (const listener of listeners)
        listener()
    },
  }
}

/** Checks for `allows`: a switch, and one of a few choices. */
export const isSwitch = (value: unknown): boolean => typeof value === 'boolean'
export const isOneOf = (...choices: readonly string[]) => (value: unknown): boolean => choices.includes(value as string)
