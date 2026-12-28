import { useSyncExternalStore } from 'react'

export interface Reading {
  steps: number
  /** Steps behind (more than 0) or ahead (less) at this point of the track. Null for nothing to compare with. */
  gap: number | null
  /** How many of the track's points have gone by. */
  far: number
}

/** Quick enough to look live, and slow enough to read. */
const EVERY_MS = 66

/** The figures on the screen while a lap goes on. Only what shows them is drawn again. */
export function createHud() {
  const listeners = new Set<() => void>()
  let reading: Reading = { steps: 0, gap: null, far: 0 }
  let shownAt = 0
  return {
    show(next: Reading) {
      const now = performance.now()
      if (next.steps !== 0 && now - shownAt < EVERY_MS)
        return
      shownAt = now
      reading = next
      for (const listener of listeners)
        listener()
    },
    read: () => reading,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type Hud = ReturnType<typeof createHud>

/** One figure from it. The component is only drawn again when that figure changes. */
export function useReading<T extends string | number | boolean | null>(hud: Hud, pick: (reading: Reading) => T): T {
  return useSyncExternalStore(hud.subscribe, () => pick(hud.read()))
}
