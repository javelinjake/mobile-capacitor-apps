import type { RefObject } from 'react'
import type { Room } from './view'
import { useLayoutEffect, useRef, useState } from 'react'

/**
 * How much room there is for the field: all of `stage`, less what is above and below `middle`. Both are measured, so the
 * safe areas and a small phone's shorter bars are already in it.
 */
export function useRoom(): { stage: RefObject<HTMLDivElement | null>, middle: RefObject<HTMLDivElement | null>, room: Room | null } {
  const stage = useRef<HTMLDivElement>(null)
  const middle = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState<Room | null>(null)

  useLayoutEffect(() => {
    const [outside, inside] = [stage.current, middle.current]
    if (!outside || !inside)
      return
    const measure = () => {
      const all = outside.getBoundingClientRect()
      const field = inside.getBoundingClientRect()
      const next = { width: all.width, height: all.height, top: field.top - all.top, bottom: all.bottom - field.bottom }
      if (next.width > 0 && next.height > 0)
        setRoom(last => last && last.width === next.width && last.height === next.height && last.top === next.top && last.bottom === next.bottom ? last : next)
    }
    measure()
    if (typeof ResizeObserver === 'undefined')
      return
    const observer = new ResizeObserver(measure)
    observer.observe(outside)
    observer.observe(inside)
    return () => observer.disconnect()
  }, [])

  return { stage, middle, room }
}
