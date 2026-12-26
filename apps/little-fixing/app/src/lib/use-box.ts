import type { RefObject } from 'react'
import { useLayoutEffect, useState } from 'react'

export interface BoxSize { width: number, height: number }

/** Points to one art pixel in a picture this big: 2 on a phone, more where there is room. */
export function pixelFor(width: number, height: number): number {
  return Math.max(2, Math.floor(Math.min(width / 170, height / 130)))
}

/** How big an element is, in points, now and whenever it changes. `atFirst` stands in until it has been drawn. */
export function useBox(element: RefObject<HTMLElement | null>, atFirst: BoxSize): BoxSize {
  const [box, setBox] = useState(atFirst)
  useLayoutEffect(() => {
    const now = element.current
    if (!now || typeof ResizeObserver === 'undefined')
      return
    const update = () => {
      const { offsetWidth: width, offsetHeight: height } = now
      if (width > 0 && height > 0)
        setBox(before => before.width === width && before.height === height ? before : { width, height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(now)
    return () => observer.disconnect()
  }, [element])
  return box
}
