import type { RefObject } from 'react'
import { createContext, useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** Whether the screens in this shell come back where they were left (`MobileShell` with `keepPlace`). */
export const KeepPlaceContext = createContext(false)

/** The link state a tab bar passes, so a screen can tell a return to its tab from a link that opens it afresh. */
export const TAB_LINK_STATE = { keepPlace: true } as const

/** How far each screen was scrolled, by history entry and by path. In memory: a new launch starts at the top. */
const places = new Map<string, number>()
const entryKey = (key: string) => `entry:${key}`
const pathKey = (path: string) => `path:${path}`

/** How long to wait for content that arrives late before giving up on the old place. */
const SETTLE_MS = 1500

/**
 * Keeps a scrolling screen's place. Going back, or returning by the tab bar, opens it where it was left; any other
 * link opens it at the top. Tapping the tab of the screen already open scrolls it to the top.
 *
 * The place is set before the first paint, so the screen does not jump. When the content is not tall enough yet (part
 * of it is still loading) it is set again as the content grows, until it is reached, the player touches the screen, or
 * `SETTLE_MS` has passed.
 */
export function useKeptPlace(ref: RefObject<HTMLElement | null>) {
  const location = useLocation()
  const type = useNavigationType()
  const fromTab = (location.state as { keepPlace?: boolean } | null)?.keepPlace === true
  // The entry the scroll is saved under: the latest one, as a screen's own tabs change the address in place.
  const entry = useRef({ key: location.key, path: location.pathname })
  const mountedAt = useRef<string | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element)
      return
    const first = mountedAt.current === null
    const samePath = entry.current.path === location.pathname
    const sameEntry = mountedAt.current === location.key
    mountedAt.current = location.key
    entry.current = { key: location.key, path: location.pathname }
    if (!first && samePath) {
      if (!sameEntry && fromTab && type !== 'POP')
        element.scrollTo({ top: 0, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      return
    }

    const place = type === 'POP' ? places.get(entryKey(location.key)) : fromTab ? places.get(pathKey(location.pathname)) : undefined
    element.scrollTop = place ?? 0
    if (!place || element.scrollTop >= place - 1)
      return
    const stop = new AbortController()
    const again = new ResizeObserver(() => {
      element.scrollTop = place
      if (element.scrollTop >= place - 1)
        stop.abort()
    })
    for (const child of element.children)
      again.observe(child)
    const timer = setTimeout(() => stop.abort(), SETTLE_MS)
    for (const event of ['pointerdown', 'wheel', 'keydown'])
      element.addEventListener(event, () => stop.abort(), { signal: stop.signal, passive: true })
    stop.signal.addEventListener('abort', () => {
      again.disconnect()
      clearTimeout(timer)
    })
    return () => stop.abort()
  }, [ref, location.key, location.pathname, type, fromTab])

  useEffect(() => {
    const element = ref.current
    if (!element)
      return
    const save = () => {
      places.set(entryKey(entry.current.key), element.scrollTop)
      places.set(pathKey(entry.current.path), element.scrollTop)
    }
    element.addEventListener('scroll', save, { passive: true })
    return () => element.removeEventListener('scroll', save)
  }, [ref])
}
