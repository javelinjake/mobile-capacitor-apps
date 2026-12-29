import { useLayoutEffect, useRef } from 'react'
import { PictureCanvas } from '@/components/PictureCanvas'
import { usePicture } from '@/lib/use-picture'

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
  const picture = usePicture(300, { isFine })
  const { width, height, brush } = picture
  const startedAt = useRef<number | null>(null)
  useLayoutEffect(() => {
    const on = brush()
    let frame = 0
    const draw = () => {
      startedAt.current ??= performance.now()
      const through = takes > 0 ? Math.min(1, (performance.now() - startedAt.current) / takes) : 1
      if (!on)
        return
      on.clearRect(0, 0, width, height)
      on.drawImage(paint({ width, height }, through), 0, 0)
      if (through < 1)
        frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [brush, paint, width, height, takes])
  return (
    <div ref={picture.box} role="img" aria-label={label} data-testid={name} className="relative size-full overflow-hidden">
      <PictureCanvas picture={picture} />
    </div>
  )
}
