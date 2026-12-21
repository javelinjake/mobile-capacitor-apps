import { useSyncExternalStore } from 'react'

export interface SeenFlag {
  /** Whether it has been shown on this device. */
  isSeen: () => boolean
  /** It has been shown: do not show it again. */
  markSeen: () => void
  /** Forget it, so it shows again (a "Show me again" row in Settings, or a test). */
  reset: () => void
  subscribe: (listener: () => void) => () => void
  /** React: `[seen, markSeen]`. */
  useSeen: () => [boolean, () => void]
}

/**
 * Something shown once on this device: a hint that a strip can be swiped, a first-run explanation. Kept under
 * `storageKey` (it is a note about the device, not a secret, and is read before the first render so the hint never
 * flashes). One per thing, made once at module level: `export const storyHint = createSeenFlag('uf-story-hint')`.
 * Where storage is not available it is remembered until the app closes, so it still shows only once a visit.
 */
export function createSeenFlag(storageKey: string): SeenFlag {
  const listeners = new Set<() => void>()
  let unsaved: boolean | null = null

  const isSeen = () => {
    if (unsaved !== null)
      return unsaved
    try {
      return localStorage.getItem(storageKey) === 'seen'
    }
    catch {
      return false
    }
  }

  const write = (seen: boolean) => {
    try {
      if (seen)
        localStorage.setItem(storageKey, 'seen')
      else
        localStorage.removeItem(storageKey)
      unsaved = null
    }
    catch {
      unsaved = seen
    }
    for (const listener of listeners)
      listener()
  }

  const markSeen = () => write(true)
  const reset = () => write(false)

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  // On the server nothing has been seen and nothing is drawn twice: the client's first render reads the device.
  const useSeen = (): [boolean, () => void] => [useSyncExternalStore(subscribe, isSeen, () => true), markSeen]

  return { isSeen, markSeen, reset, subscribe, useSeen }
}
