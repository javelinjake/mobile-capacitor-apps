import type { Shown } from './shown'

/** Holds what is on the screen, and tells whoever is listening when something in it has changed, and only then. */
export function createScreen() {
  let now: Shown | undefined
  const listeners = new Set<() => void>()
  return {
    get now() { return now },
    show(next: Shown) {
      if (now && (Object.keys(next) as (keyof Shown)[]).every(key => next[key] === now![key]))
        return
      now = next
      for (const listener of listeners)
        listener()
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
