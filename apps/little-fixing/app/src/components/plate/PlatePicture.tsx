import type { Plate, Save } from '@ld/little-fixing-core'
import type { MadeIn } from '@/world/art/mat/plastics'
import type { Shown } from '@/world/art/plate/paint-plate'
import { plateSize, tallest, village } from '@ld/little-fixing-core'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useCalm } from '@/lib/use-calm'
import { paintPlate } from '@/world/art/plate/paint-plate'
import { smallPlan } from '@/world/art/plate/plan'

/** Points to one art pixel. */
const TIMES = 2
/** Milliseconds before the nozzle moves on by a square. */
const A_MOVE = 190
const NOWHERE: ReadonlyMap<number, number> = new Map()

/**
 * A plate as it was laid out, to look at and not to touch. Each thing on it goes by the name of its picture. With `made`, from 0 to 1, it is on a printer: every thing on it
 * goes up a little at a time, all together, with the nozzle going back and across over the top.
 */
export function PlatePicture({ save, kind, madeIn, things, made }: { save: Save, kind: Plate['kind'], madeIn: MadeIn, things: Plate['things'], made?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const isCalm = useCalm()
  const [move, setMove] = useState(0)
  const size = plateSize(village, save, kind)
  const tall = tallest(things)
  const plan = useMemo(() => smallPlan(size, tall), [size, tall])
  const isPrinting = made !== undefined
  useEffect(() => {
    if (isCalm || !isPrinting)
      return
    const timer = setInterval(() => setMove(before => before + 1), A_MOVE)
    return () => clearInterval(timer)
  }, [isCalm, isPrinting])

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    const shown = things.map(({ item, block, x, y }, id): Shown => ({ id, item, block, now: block, at: { x, y } }))
    // There and back again, a square at a time.
    const across = move % (2 * size)
    const nozzle = isPrinting ? 0.5 + (across < size ? across : 2 * size - 1 - across) : size / 2
    const height = isPrinting ? made * tall : tall
    paintPlate(brush, plan, { things: shown, madeIn, held: null, chosen: null, lifts: NOWHERE, rail: height, nozzle, isNeat: false, made: isPrinting ? height : undefined })
  }, [plan, things, madeIn, size, tall, made, isPrinting, move])

  return <canvas ref={canvas} width={plan.width} height={plan.height} aria-hidden="true" className="shrink-0" style={{ width: plan.width * TIMES, height: plan.height * TIMES, imageRendering: 'pixelated' }} />
}
