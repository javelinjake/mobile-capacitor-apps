import type { Corner } from '@ld/little-fixing-core'
import { paperAt } from '@ld/little-fixing-core'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'
import { createCornersPainter } from './paint-corners'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 300 }

/** The bed from above, with a knob and a slip of paper at each corner. */
export function CornersPicture({ part, corners, last }: { part: string, corners: readonly Corner[], last: number | null }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const paint = useMemo(() => createCornersPainter(width, height, part), [width, height, part])

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    paint(brush, corners, last)
  }, [paint, corners, last])

  const dragging = corners.filter(corner => paperAt(corner) === 'drags').length
  return (
    <div ref={box} role="img" aria-label={`The bed from above. The paper just drags at ${dragging} of its 4 corners.`} data-testid="corners" className="relative size-full overflow-hidden">
      <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
    </div>
  )
}
