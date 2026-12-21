import { useSyncExternalStore } from 'react'
import { impact, notification } from './haptics'

/** Buttons and other things a tap on which gets a light tick. */
const TAPPABLE = 'button, a[href], [role="button"], [role="option"], [role="tab"], summary, label[for]'

export interface HapticsPreference {
  /** Whether vibration is on (the default). */
  isOn: () => boolean
  setOn: (on: boolean) => void
  subscribe: (listener: () => void) => () => void
  /** A buzz for an outcome, if vibration is on. Never throws. */
  buzz: (type: 'success' | 'warning' | 'error') => void
  /** A single tick for a beat that is not a button press (a countdown, a card flip), if vibration is on. */
  tick: (strength?: 'light' | 'medium' | 'heavy') => void
  /**
   * A light tick on every button press, app-wide, if vibration is on. Disabled controls and anything inside
   * the `skip` selector (`[data-haptics="none"]` by default) are skipped. Returns the clean-up.
   */
  installTapHaptics: () => () => void
  /** React: `[on, setOn]`. */
  useSetting: () => [boolean, (on: boolean) => void]
}

export interface HapticsOptions {
  /** What counts as a press for the tap tick. Defaults to buttons, links, options, tabs and labels. */
  tappable?: string
  /** Presses inside this are skipped by the tap tick. Defaults to `[data-haptics="none"]`. */
  skip?: string
}

/**
 * An app's vibration switch, kept on this device under `storageKey` (it is a preference, not a secret), with the
 * haptics that respect it. Lifted from Pixel Pitch. One per app, made once at module level:
 * `export const haptics = createHapticsPreference('uf-haptics')`. An app whose tap sounds already mark their buttons
 * passes the same `tappable` and `skip` selectors, so a press ticks exactly when it clicks.
 */
export function createHapticsPreference(storageKey: string, options: HapticsOptions = {}): HapticsPreference {
  const tappable = options.tappable ?? TAPPABLE
  const skip = options.skip ?? '[data-haptics="none"]'
  const listeners = new Set<() => void>()
  // Used when storage is not available: the switch still applies until the app closes.
  let unsaved: boolean | null = null

  const isOn = () => {
    if (unsaved !== null)
      return unsaved
    try {
      return localStorage.getItem(storageKey) !== 'off'
    }
    catch {
      return true
    }
  }

  const setOn = (on: boolean) => {
    try {
      localStorage.setItem(storageKey, on ? 'on' : 'off')
      unsaved = null
    }
    catch {
      unsaved = on
    }
    for (const listener of listeners)
      listener()
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  const buzz = (type: 'success' | 'warning' | 'error') => {
    if (isOn())
      void notification(type)
  }

  const tick = (strength: 'light' | 'medium' | 'heavy' = 'light') => {
    if (isOn())
      void impact(strength)
  }

  const installTapHaptics = () => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest(tappable) : null
      if (!target || (target as HTMLButtonElement).disabled || target.getAttribute('aria-disabled') === 'true' || target.closest(skip))
        return
      tick('light')
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }

  const useSetting = (): [boolean, (on: boolean) => void] => [useSyncExternalStore(subscribe, isOn, () => true), setOn]

  return { isOn, setOn, subscribe, buzz, tick, installTapHaptics, useSetting }
}

/**
 * The strength of a countdown's tick with `secondsLeft` to go: building from light to heavy over the last ten, so
 * the end can be felt coming. Strength rather than length, since iOS offers three strengths and no durations.
 * Null above ten.
 */
export function countdownStrength(secondsLeft: number): 'light' | 'medium' | 'heavy' | null {
  if (secondsLeft > 10 || secondsLeft < 1)
    return null
  if (secondsLeft >= 7)
    return 'light'
  if (secondsLeft >= 4)
    return 'medium'
  return 'heavy'
}

/** One countdown beat through `haptics`: the strength for the second, and a double beat on the last one. */
export function countdownBeat(haptics: Pick<HapticsPreference, 'tick'>, secondsLeft: number) {
  const strength = countdownStrength(secondsLeft)
  if (!strength)
    return
  haptics.tick(strength)
  if (secondsLeft === 1)
    setTimeout(() => haptics.tick('heavy'), 140)
}
