import { useSyncExternalStore } from 'react'

/** Whether a dart is about to be thrown, so nothing outside the game reloads the page in the middle of one. */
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
