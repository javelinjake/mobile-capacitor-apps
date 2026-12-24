import type { RefObject } from 'react'
import { BAR_GOOD, barAt } from '@ld/treble-top-core'
import { useEffect, useEffectEvent, useRef } from 'react'

/** The marker's own width and the gap at each end, in rem. */
const MARKER = 0.625
const GAP = 0.5
const TRAVEL = `(100% - ${MARKER + GAP * 2}rem)`

/** Where the middle of the marker is, from -1 to 1, as a place along the bar. */
const along = (position: number) => `calc(${GAP}rem + ${(position + 1) / 2} * ${TRAVEL})`

/** The green part of the bar: as much of it as really is good weight. */
export const GOOD_ZONE = {
  left: `calc(${along(-BAR_GOOD)} + ${MARKER / 2}rem)`,
  width: `calc(${BAR_GOOD} * ${TRAVEL})`,
}

export interface Bar {
  marker: RefObject<HTMLSpanElement | null>
  /** Where it is this instant. */
  read: () => number
}

/** The bar for tapping to throw. It moves by itself, outside React, and is read the moment somebody taps. */
export function useBar(isMoving: boolean): Bar {
  const marker = useRef<HTMLSpanElement>(null)
  const setOffAt = useRef(0)
  const read = () => barAt(performance.now() - setOffAt.current)

  const draw = useEffectEvent(() => {
    if (marker.current)
      marker.current.style.left = along(read())
  })

  useEffect(() => {
    if (!isMoving)
      return
    setOffAt.current = performance.now()
    let frame = requestAnimationFrame(function next() {
      draw()
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [isMoving])

  return { marker, read }
}
