import { useLayoutEffect, useMemo, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'
import { createFitPainter, planFit } from './paint-fit'
import { goesOn } from './shapes'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }

/** The new part and what it goes on, on the mat, with the gap between them at the stop you are on. */
export function FitPicture({ part, stop, nudge, hasRing, label }: { part: string, stop: number, nudge: number, hasRing: boolean, label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const paint = useMemo(() => createFitPainter(width, height, planFit(width, height, goesOn(part))), [width, height, part])

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    paint(brush, stop, nudge, hasRing)
  }, [paint, stop, nudge, hasRing])

  return (
    <div ref={box} role="img" aria-label={label} data-testid="fit" className="relative size-full overflow-hidden">
      <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
    </div>
  )
}
