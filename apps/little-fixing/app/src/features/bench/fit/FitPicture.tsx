import { useLayoutEffect, useMemo } from 'react'
import { PictureCanvas } from '@/components/PictureCanvas'
import { usePicture } from '@/lib/use-picture'
import { createFitPainter, planFit } from './paint-fit'
import { goesOn } from './shapes'

/** The new part and what it goes on, on the mat, with the gap between them at the stop you are on. */
export function FitPicture({ part, stop, nudge, hasRing, label }: { part: string, stop: number, nudge: number, hasRing: boolean, label: string }) {
  const picture = usePicture(420)
  const { width, height, brush } = picture
  const paint = useMemo(() => createFitPainter(width, height, planFit(width, height, goesOn(part))), [width, height, part])

  useLayoutEffect(() => {
    const on = brush()
    if (!on)
      return
    paint(on, stop, nudge, hasRing)
  }, [brush, paint, stop, nudge, hasRing])

  return (
    <div ref={picture.box} role="img" aria-label={label} data-testid="fit" className="relative size-full overflow-hidden">
      <PictureCanvas picture={picture} />
    </div>
  )
}
