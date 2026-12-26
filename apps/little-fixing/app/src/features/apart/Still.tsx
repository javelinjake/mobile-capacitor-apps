import { useLayoutEffect, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 300 }

/** A picture on the mat that does not move. `paint` must be the same function until there is something new to paint. */
export function Still({ label, name, paint }: { label: string, name: string, paint: (room: { width: number, height: number }) => HTMLCanvasElement }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.clearRect(0, 0, width, height)
    brush.drawImage(paint({ width, height }), 0, 0)
  }, [paint, width, height])
  return (
    <div ref={box} role="img" aria-label={label} data-testid={name} className="relative size-full overflow-hidden">
      <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
    </div>
  )
}
