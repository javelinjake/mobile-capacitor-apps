import type { Weekend } from '@ld/mudfest-core'
import type { Picture } from '@/lib/world'
import { useState } from 'react'
import { bestPush } from '@/lib/game/live'

/** A finger drawing a line through the mud and out through the hedge, until you have done it yourself once. */
export function TractorHint({ weekend, picture }: { weekend: Weekend, picture: Picture }) {
  // Worked out once: a hint that moves about cannot be followed.
  const [line] = useState(() => {
    const push = bestPush(weekend)
    if (!push)
      return null
    const [from, to] = push.map(([x, y]) => picture.screenAt(x, y).join(' '))
    return `M${from} L${to}`
  })
  if (!line)
    return null
  return (
    <svg className="mf-hint pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      <path d={line} className="mf-hint-line" pathLength={1} />
      <circle r="17" className="mf-hint-finger" style={{ offsetPath: `path("${line}")` }} />
    </svg>
  )
}
