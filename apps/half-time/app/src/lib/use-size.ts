import type { RefObject } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'

/** How big an element is on this screen, so a chart can be drawn at its real size instead of being stretched. */
export function useSize<Element extends HTMLElement>(): [RefObject<Element | null>, { width: number, height: number }] {
  const ref = useRef<Element>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element)
      return
    const measure = () => {
      const { width, height } = element.getBoundingClientRect()
      setSize(last => last.width === width && last.height === height ? last : { width, height })
    }
    measure()
    if (typeof ResizeObserver === 'undefined')
      return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return [ref, size]
}
