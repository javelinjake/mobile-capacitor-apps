import type { Weekend } from '@ld/mudfest-core'
import type { Picture } from '@/lib/world'
import { GW } from '@ld/mudfest-core'
import { useState } from 'react'
import { worstMud } from '@/lib/game/live'

/** A finger drawing a line through the worst of the mud and into the hedge, until you have done it yourself once. */
export function TractorHint({ weekend, picture }: { weekend: Weekend, picture: Picture }) {
  // Worked out once: a hint that moves about cannot be followed.
  const [line] = useState(() => {
    const spot = worstMud(weekend, 0.3)
    if (!spot)
      return null
    const [x, y] = spot
    const side = x > GW / 2 ? 1 : -1
    const from = picture.screenAt(x - side * 3, y + 0.4)
    const by = picture.screenAt(x, y)
    const to = picture.screenAt(side > 0 ? GW - 0.2 : 0.2, y + 0.8)
    return `M${from.join(' ')} Q${by.join(' ')} ${to.join(' ')}`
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
