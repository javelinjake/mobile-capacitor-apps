import type { View } from '@ld/little-fixing-core'
import type { OrientationLock } from '@ld/native/orientation'
import { useSyncExternalStore } from 'react'

export type Shape = View['shape']
export const WALKS = ['arrows', 'joystick', 'follow', 'tap'] as const
export type Walk = typeof WALKS[number]
export const SIZES = ['small', 'medium', 'large'] as const
export type Size = typeof SIZES[number]
export const WAYS_UP = ['any', 'portrait', 'landscape'] as const satisfies readonly OrientationLock[]

/** Words as they are, larger, or in the phone's own letters, which are easier to read than pixels. */
export const WORDS = ['normal', 'large', 'plain'] as const
export type Words = typeof WORDS[number]
/** What the handheld is printed in. Sand to begin with; the rest are earned. */
export const SHELLS = ['sand', 'sea', 'coral', 'leaf', 'night', 'wood', 'silk', 'glow', 'brass'] as const
export type Shell = typeof SHELLS[number]

export interface Buttons {
  walk: Walk
  size: Size
}

/** The Controls and Settings pages. Kept on this phone, and not part of the village's save. */
export interface Prefs {
  /** Each way up remembers its own. */
  upright: Buttons
  sideways: Buttons
  /** A and B on the left. */
  isSwapped: boolean
  /** How solid the sideways buttons are, as a percentage. */
  solid: number
  /** Sideways, a tap on open ground walks you there. Off, only a tap on a person, a door or a thing does. */
  tapsToWalk: boolean
  wayUp: OrientationLock
  hasSound: boolean
  hasMusic: boolean
  words: Words
  /** Footprints lead to your next job all the time, and not only when you ask. */
  isLed: boolean
  /** The clock runs at half speed. */
  hasLongerDays: boolean
  /** Marks the plastics that suit the job. */
  namesPlastic: boolean
  /** No flicker or flashing, whatever the phone says about motion. */
  isSteady: boolean
  /** Everything that can be done without being quick, or in time, begins that way. */
  hasSteadyHands: boolean
  shell: Shell
}

export const SOLID = { least: 25, most: 100, step: 5 }
const KEY = 'lf-prefs'
export const DEFAULTS: Prefs = {
  upright: { walk: 'arrows', size: 'medium' },
  sideways: { walk: 'arrows', size: 'medium' },
  isSwapped: false,
  solid: 80,
  tapsToWalk: true,
  wayUp: 'any',
  hasSound: true,
  hasMusic: true,
  words: 'normal',
  isLed: false,
  hasLongerDays: false,
  namesPlastic: false,
  isSteady: false,
  hasSteadyHands: false,
  shell: 'sand',
}

/** What was stored, with anything missing or not understood put back to the default. */
export function readPrefs(stored: string | null): Prefs {
  try {
    const found = JSON.parse(stored ?? '{}') as Partial<Record<keyof Prefs, unknown>> | null
    return {
      upright: buttons(found?.upright, DEFAULTS.upright),
      sideways: buttons(found?.sideways, DEFAULTS.sideways),
      isSwapped: found?.isSwapped === true,
      solid: typeof found?.solid === 'number' ? toSolid(found.solid) : DEFAULTS.solid,
      tapsToWalk: found?.tapsToWalk !== false,
      wayUp: oneOf(WAYS_UP, found?.wayUp, DEFAULTS.wayUp),
      hasSound: found?.hasSound !== false,
      hasMusic: found?.hasMusic !== false,
      words: oneOf(WORDS, found?.words, DEFAULTS.words),
      isLed: found?.isLed === true,
      hasLongerDays: found?.hasLongerDays === true,
      namesPlastic: found?.namesPlastic === true,
      isSteady: found?.isSteady === true,
      hasSteadyHands: found?.hasSteadyHands === true,
      shell: oneOf(SHELLS, found?.shell, DEFAULTS.shell),
    }
  }
  catch {
    return DEFAULTS
  }
}

function buttons(found: unknown, fallback: Buttons): Buttons {
  const { walk, size } = (found ?? {}) as Partial<Record<keyof Buttons, unknown>>
  return { walk: oneOf(WALKS, walk, fallback.walk), size: oneOf(SIZES, size, fallback.size) }
}

function oneOf<Value>(options: readonly Value[], found: unknown, fallback: Value): Value {
  return options.includes(found as Value) ? found as Value : fallback
}

/** A step of five between 25 and 100. */
export function toSolid(value: number): number {
  return Math.max(SOLID.least, Math.min(SOLID.most, Math.round(value / SOLID.step) * SOLID.step))
}

function load(): string | null {
  try {
    return localStorage.getItem(KEY)
  }
  catch {
    return null
  }
}

let current = readPrefs(load())
const listeners = new Set<() => void>()

export function updatePrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  }
  catch {
    // No storage: the choice still counts until the app closes.
  }
  for (const listener of listeners)
    listener()
}

export function getPrefs(): Prefs {
  return current
}

/** Calls back whenever a choice changes. Returns a way to stop. */
export function onPrefs(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(onPrefs, getPrefs, getPrefs)
}

/** Whether a tap on open ground walks you there. Upright no button is near it, and with "Just tap" there is no other way. */
export function tapsGround({ sideways, tapsToWalk }: Prefs, shape: Shape): boolean {
  return shape === 'upright' || sideways.walk === 'tap' || tapsToWalk
}

/** How much bigger or smaller a button is drawn. Sideways there is room for a larger large. */
export function scaleOf(size: Size, shape: Shape): number {
  if (size === 'large')
    return shape === 'upright' ? 1.08 : 1.15
  return size === 'small' ? 0.85 : 1
}
