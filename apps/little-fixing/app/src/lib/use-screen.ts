import type { Screen } from '@ld/little-fixing-core'
import type { RefObject } from 'react'
import { useLayoutEffect, useState } from 'react'

/** Styles for the hidden box that is measured: the whole screen, padded by the safe areas. */
export const PROBE = 'pointer-events-none invisible fixed inset-0 pt-[var(--safe-top)] pr-[var(--safe-right)] pb-[var(--safe-bottom)] pl-[var(--safe-left)]'

function measure(probe: HTMLElement): Screen {
  const style = getComputedStyle(probe)
  const points = (value: string) => Number.parseFloat(value) || 0
  return {
    width: probe.offsetWidth,
    height: probe.offsetHeight,
    density: window.devicePixelRatio || 1,
    safe: { top: points(style.paddingTop), bottom: points(style.paddingBottom), left: points(style.paddingLeft), right: points(style.paddingRight) },
  }
}

const isSame = (one: Screen, two: Screen) => JSON.stringify(one) === JSON.stringify(two)

/** The screen as it is now: its size, its pixels and its safe areas. Null until it has been measured. */
export function useScreen(probe: RefObject<HTMLElement | null>): Screen | null {
  const [screen, setScreen] = useState<Screen | null>(null)
  useLayoutEffect(() => {
    const element = probe.current
    if (!element)
      return
    const update = () => setScreen((before) => {
      const now = measure(element)
      return before && isSame(before, now) ? before : now
    })
    update()
    // The padding changes the inner size, so this also hears the safe areas arriving a moment after a turn.
    const observer = new ResizeObserver(update)
    observer.observe(element)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [probe])
  return screen
}
