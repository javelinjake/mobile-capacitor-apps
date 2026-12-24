import type { RefObject } from 'react'
import type { View } from '@/lib/drawing/view'
import { useLayoutEffect, useMemo, useState } from 'react'
import { fitBeach } from '@/lib/drawing/view'
import { useSize } from '@/lib/use-size'

export interface BeachRoom {
  /** On the box the beach fills. */
  boxRef: RefObject<HTMLDivElement | null>
  /** On whatever is over the sea. */
  titleRef: RefObject<HTMLElement | null>
  /** On the panel at the bottom. */
  panelRef: RefObject<HTMLDivElement | null>
  /** How tall the panel is at this moment. */
  panel: number
  /** Nothing until the box has been measured. */
  view?: View
}

/**
 * Measures what is over the beach and fits the beach to what is left. While `isFitting` is false the panel can grow
 * without the sand changing size: it is fitted to how tall the panel was before.
 */
export function useBeachRoom(isFitting = true): BeachRoom {
  const [boxRef, { width, height }] = useSize<HTMLDivElement>()
  const [titleRef, { height: title }] = useSize<HTMLElement>()
  const [panelRef, { height: panel }] = useSize<HTMLDivElement>()
  const [needs, setNeeds] = useState(0)

  // Read from the page and not from `panel`, which is still the last panel's height when a new one has just gone in.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- after every change, and setting the same height again changes nothing
  useLayoutEffect(() => {
    if (isFitting && panelRef.current)
      setNeeds(panelRef.current.getBoundingClientRect().height)
  })

  const view = useMemo(() => width > 0 && height > 0 && needs > 0 ? fitBeach({ width, height, title, panel: needs }) : undefined, [width, height, title, needs])
  return { boxRef, titleRef, panelRef, panel, view }
}
