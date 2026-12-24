import { useCallback, useSyncExternalStore } from 'react'

/**
 * Whether a CSS media query matches, for the few layouts where parts move to a different place on a bigger screen.
 * Anything that only changes size or order is a Tailwind variant instead. False where there is no `matchMedia`.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((listener: () => void) => {
    const list = typeof window.matchMedia === 'function' ? window.matchMedia(query) : undefined
    list?.addEventListener('change', listener)
    return () => list?.removeEventListener('change', listener)
  }, [query])

  return useSyncExternalStore(
    subscribe,
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  )
}
