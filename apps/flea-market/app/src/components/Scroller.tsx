import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'

/**
 * The part of a sheet that scrolls on a short phone. While some of it is out of sight a keyboard can reach it, because
 * there may be nothing in it to press.
 */
export function Scroller({ children, className }: { children: ReactNode, className: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [isCutOff, setCutOff] = useState(false)

  function measure() {
    const { scrollHeight, clientHeight } = box.current!
    setCutOff(scrollHeight > clientHeight + 1)
  }

  // After every drawing, because what is in it changes, and whenever the screen changes size.
  useLayoutEffect(measure)
  useLayoutEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  return <div ref={box} tabIndex={isCutOff ? 0 : undefined} className={`overflow-y-auto overscroll-contain ${className}`}>{children}</div>
}
