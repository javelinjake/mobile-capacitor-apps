import type { PointerEvent, ReactNode } from 'react'
import { useCallback, useLayoutEffect, useRef } from 'react'
import { pixelFor, useBox } from '@/lib/use-box'
import { useFrames } from './use-frames'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }

export interface ArtSize { width: number, height: number }
export interface ArtPoint { x: number, y: number }

/** Thirty pictures a second is plenty for pixels this big, and half the work of sixty for an old phone. */
const A_PICTURE = 1 / 32

/**
 * A picture that fills the top of a big day’s page, or its left half. `paint` is handed a clear canvas and how big it is in
 * art pixels, whenever it is a different function: so make it with `useCallback`, or `useMemo`, from what it shows.
 *
 * `onPoint` is a finger or a mouse on it, in the same pixels. It is only ever a quicker way to do something there is a button
 * for as well, because nobody can reach it with a keyboard. `onDrag` is the same finger as it moves, until it is lifted. Real
 * buttons can go on top, as `children`.
 *
 * Something that goes along by itself, like people walking or a firework, is `isMoving`, and paints itself from the seconds it
 * is given. Nothing on the rest of the page is drawn again for that.
 */
export function BigDayPicture({ label, paint, isMoving = false, isShow = false, onLeave, onPoint, onDrag, children }: {
  /** All there is to see in it, for somebody who cannot. */
  label: string
  paint: (brush: CanvasRenderingContext2D, size: ArtSize, seconds: number) => void
  /** Paints it again all the time, for a picture that goes along by itself: `seconds` is how long that has been. Never with things calm. */
  isMoving?: boolean
  /** It is something to watch, and there is nothing to press but the button: sideways it has two thirds of the page rather than half. */
  isShow?: boolean
  /** The × in the corner. The page covers the handheld, so on a phone with no Back it is the only way out: `leave`, or `done` once it is over. */
  onLeave: () => void
  onPoint?: (at: ArtPoint, size: ArtSize) => void
  onDrag?: (at: ArtPoint, size: ArtSize) => void
  children?: ReactNode
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]

  const clock = useRef({ seconds: 0, waited: 0 })

  const show = useCallback(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    brush.clearRect(0, 0, width, height)
    paint(brush, { width, height }, clock.current.seconds)
  }, [paint, width, height])
  useLayoutEffect(show, [show])
  useFrames(isMoving, (seconds) => {
    const { current } = clock
    current.seconds += seconds
    current.waited += seconds
    if (current.waited < A_PICTURE)
      return
    current.waited = 0
    show()
  })

  function tell(event: PointerEvent<HTMLCanvasElement>, what: ((at: ArtPoint, size: ArtSize) => void) | undefined) {
    const { left, top } = event.currentTarget.getBoundingClientRect()
    what?.({ x: (event.clientX - left) / pixel, y: (event.clientY - top) / pixel }, { width, height })
  }
  const pointing = onPoint && {
    onPointerDown: (event: PointerEvent<HTMLCanvasElement>) => {
      // It goes on being this finger’s, even off the edge of the picture.
      if (onDrag)
        event.currentTarget.setPointerCapture?.(event.pointerId)
      tell(event, onPoint)
    },
    onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => {
      if (event.buttons > 0)
        tell(event, onDrag)
    },
  }

  return (
    <div ref={box} className={`lf-big-day relative size-full overflow-hidden ${isShow ? 'lf-show' : ''}`}>
      <div role="img" aria-label={label} data-testid="big-day-picture">
        <canvas ref={canvas} width={width} height={height} className={`lf-bench ld-fade-in ${onDrag ? 'touch-none' : ''}`} style={{ width: width * pixel, height: height * pixel }} {...pointing} />
      </div>
      {children}
      <button type="button" aria-label="Wander off" className="lf-turn absolute top-2 right-2" onClick={onLeave}>×</button>
    </div>
  )
}
