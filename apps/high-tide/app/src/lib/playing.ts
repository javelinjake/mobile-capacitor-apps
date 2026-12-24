import { useSyncExternalStore } from 'react'

/** Whether a tide is coming in, so nothing outside the game reloads the page in the middle of it. */
let isPlaying = false
const listeners = new Set<() => void>()

export function setPlaying(playing: boolean) {
  isPlaying = playing
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useIsPlaying(): boolean {
  return useSyncExternalStore(subscribe, () => isPlaying)
}
