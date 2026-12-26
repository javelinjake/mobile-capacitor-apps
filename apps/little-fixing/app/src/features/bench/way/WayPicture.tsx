import type { Lay, WayFacts } from '@ld/little-fixing-core'
import type { Motion } from './motion'
import { lying } from '@ld/little-fixing-core'
import { useCallback, useMemo } from 'react'
import { MatCanvas } from '../MatCanvas'
import { useMat } from '../use-mat'
import { bentAt, LONGEST_BEND, weakest } from './motion'
import { createWayPainter, planWay } from './paint-way'
import { useMotion } from './use-motion'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }

/** The part on the bed, which goes round under your finger. Everything it does can be done from the choices beside it. */
export function WayPicture({ part, way, lay, bends, isCalm, label, onLay }: {
  part: string
  way: WayFacts
  lay: Lay | null
  bends: number
  isCalm: boolean
  label: string
  onLay: (lay: Lay) => void
}) {
  const mat = useMat(ORDINARY)
  const { width, height, brush } = mat
  const plan = useMemo(() => planWay(width, height, part, way), [width, height, part, way])
  const painter = useMemo(() => createWayPainter(plan), [plan])
  const crack = useMemo(() => weakest(plan.solid), [plan])
  const { holds, needsProps } = lay ? lying(way, lay) : { holds: true, needsProps: false }

  const onPaint = useCallback((motion: Motion, arrowOut: number) => {
    const on = brush()
    if (!on)
      return
    const { bend, gone } = bentAt(motion.bending, holds, plan.solid.size[plan.solid.pull]!)
    // The props only go under once it is down, and they are out of the way while it bends.
    const isDown = motion.lift === 0
    painter.paint(on, {
      turn: motion.turn,
      lift: motion.lift,
      bend,
      broken: gone === null ? null : { at: crack, gone },
      hasProps: isDown && needsProps && (motion.bending === null || motion.bending >= LONGEST_BEND),
    }, arrowOut)
  }, [brush, painter, plan, crack, holds, needsProps])

  const fingers = useMotion({ lay, bends, isCalm, isNodding: lay === null, onPaint, onLay })
  return (
    <div ref={mat.box} role="img" aria-label={label} data-testid="way" data-lay={lay ?? undefined} className="relative size-full touch-none cursor-grab overflow-hidden" {...fingers}>
      <MatCanvas mat={mat} />
    </div>
  )
}
