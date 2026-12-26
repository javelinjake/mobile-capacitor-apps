import { useLayoutEffect, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 300 }

/**
 * A picture on the mat with nothing to press on it. `paint` must be the same function until there is something new to
 * paint. If it `takes` a while it is painted as it goes, from 0 to 1, once, and otherwise it is only ever how it ends up.
 */
export function MatPicture({ label, name, paint, takes = 0, isFine = false }: {
  label: string
  name: string
  paint: (room: { width: number, height: number }, through: number) => HTMLCanvasElement
  /** Milliseconds. */
  takes?: number
  /** One pixel of it to a point, for a picture that picks its own size of pixel. */
  isFine?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = isFine ? 1 : pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const startedAt = useRef<number | null>(null)
  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    let frame = 0
    const draw = () => {
      startedAt.current ??= performance.now()
      const through = takes > 0 ? Math.min(1, (performance.now() - startedAt.current) / takes) : 1
      if (!brush)
        return
      brush.clearRect(0, 0, width, height)
      brush.drawImage(paint({ width, height }, through), 0, 0)
      if (through < 1)
        frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [paint, width, height, takes])
  return (
    <div ref={box} role="img" aria-label={label} data-testid={name} className="relative size-full overflow-hidden">
      <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
    </div>
  )
}
