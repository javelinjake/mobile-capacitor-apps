import type { Corner } from '@ld/little-fixing-core'
import { paperAt } from '@ld/little-fixing-core'
import { useLayoutEffect, useMemo } from 'react'
import { PictureCanvas } from '@/components/PictureCanvas'
import { usePicture } from '@/lib/use-picture'
import { createCornersPainter } from './paint-corners'

/** The bed from above, with a knob and a slip of paper at each corner. */
export function CornersPicture({ part, corners, last }: { part: string, corners: readonly Corner[], last: number | null }) {
  const picture = usePicture(300)
  const { width, height, brush } = picture
  const paint = useMemo(() => createCornersPainter(width, height, part), [width, height, part])

  useLayoutEffect(() => {
    const on = brush()
    if (!on)
      return
    paint(on, corners, last)
  }, [brush, paint, corners, last])

  const dragging = corners.filter(corner => paperAt(corner) === 'drags').length
  return (
    <div ref={picture.box} role="img" aria-label={`The bed from above. The paper just drags at ${dragging} of its 4 corners.`} data-testid="corners" className="relative size-full overflow-hidden">
      <PictureCanvas picture={picture} />
    </div>
  )
}
