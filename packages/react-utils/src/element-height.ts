import { useCallback, useState } from 'react'

/**
 * The live height of an element, in CSS pixels: pass the returned ref to it. 0 until it is drawn, and again after it
 * goes. For framing a game or a map in the space its panels leave.
 */
export function useElementHeight<T extends HTMLElement>(): [(element: T | null) => void, number] {
  const [height, setHeight] = useState(0)
  const ref = useCallback((element: T | null) => {
    if (!element)
      return
    const observer = new ResizeObserver(() => setHeight(element.getBoundingClientRect().height))
    observer.observe(element)
    setHeight(element.getBoundingClientRect().height)
    return () => {
      observer.disconnect()
      setHeight(0)
    }
  }, [])
  return [ref, height]
}
