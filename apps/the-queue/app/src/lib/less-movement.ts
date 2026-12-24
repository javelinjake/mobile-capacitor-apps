import { useSyncExternalStore } from 'react'
import { useSettings } from './game/game'

const asked = () => window.matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(listener: () => void) {
  const query = asked()
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** Whether the queue stands still: what they chose in Settings, or what the phone's set to until they do. */
export function useLessMovement(): boolean {
  const phoneAsksForLess = useSyncExternalStore(subscribe, () => asked().matches, () => false)
  return useSettings().lessMovement ?? phoneAsksForLess
}
