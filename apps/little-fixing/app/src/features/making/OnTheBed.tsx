import type { Printer } from '@ld/little-fixing-core'
import { printKey } from '@ld/little-fixing-core'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useCalm } from '@/lib/use-calm'
import { paintNozzle, paintPrinter, RAIL_UP, RAIL_WIDE, rowsMade } from '@/world/art/printer'

/** Points to one art pixel. */
const TIMES = 3
/** Milliseconds before the nozzle moves on. */
const A_MOVE = 170
/** There, back, and across. */
const PLACES = [3, 2, 1, 0, 1, 2]

/** The printer as it stands in the room, with as much of the print on its bed as there is of it so far. */
export function OnTheBed({ kind, job }: { kind: Printer['kind'], job: NonNullable<Printer['job']> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const isCalm = useCalm()
  const [move, setMove] = useState(0)
  const size = kind === 'large' ? 'large' : 'small'
  const part = printKey(job)
  const made = rowsMade(job)

  useEffect(() => {
    if (isCalm)
      return
    const timer = setInterval(() => setMove(before => (before + 1) % PLACES.length), A_MOVE)
    return () => clearInterval(timer)
  }, [isCalm])

  const [width, height] = size === 'large' ? [42, 46] : [26, 34]
  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.clearRect(0, 0, width, height)
    brush.drawImage(paintPrinter(kind, 'printing', part, made), 0, 0)
    const nozzle = paintNozzle(RAIL_WIDE[size], PLACES[move]! * (size === 'large' ? 9 : 4))
    brush.drawImage(nozzle, 4, height - RAIL_UP[size] - made - nozzle.height)
  }, [kind, size, part, made, move, width, height])

  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" className="shrink-0" style={{ width: width * TIMES, height: height * TIMES, imageRendering: 'pixelated' }} />
}
