import { useSyncExternalStore } from 'react'
import { getPrefs, usePrefs } from './prefs'

const QUESTION = '(prefers-reduced-motion: reduce)'

/** Asked of the browser each time, and a page drawn without one (a test, a server) has nobody asking for less. */
const wantsLess = () => typeof window.matchMedia === 'function' && window.matchMedia(QUESTION).matches

function subscribe(listener: () => void) {
  if (typeof window.matchMedia !== 'function')
    return () => {}
  const query = window.matchMedia(QUESTION)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/**
 * Whether things should keep still: the phone asks for less motion, or "Steady lights" is on. Not the shared
 * `useReducedEffects`, which also counts a phone that says it has four cores or fewer. Every iPhone says so, and the
 * little things that move here are cheap enough for any phone.
 */
export function useCalm(): boolean {
  const { isSteady } = usePrefs()
  return useSyncExternalStore(subscribe, wantsLess, () => false) || isSteady
}

/** The same question from outside a page. */
export const isCalmNow = (): boolean => getPrefs().isSteady || wantsLess()
