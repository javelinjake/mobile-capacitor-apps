import { useSyncExternalStore } from 'react'
import { usePrefs } from './prefs'

const QUESTION = '(prefers-reduced-motion: reduce)'

function subscribe(listener: () => void) {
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
  const wantsLess = useSyncExternalStore(subscribe, () => window.matchMedia(QUESTION).matches, () => false)
  return wantsLess || isSteady
}
