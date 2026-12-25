import { useEffect, useRef } from 'react'
import { useCalm } from '@/lib/use-calm'

/** Paints one moment. `now` is seconds since the picture opened, and stays at 0 when nothing should move. */
export type PaintMoment = (brush: CanvasRenderingContext2D, now: number, isCalm: boolean) => void

/** Seconds between one look and the next. Slow enough to cost nothing, quick enough for a tail or a printer. */
const BEAT = 0.2

/** A painted picture with small things moving in it. `getPaint` fetches the art, which is only needed once a page wants it. */
export function MovingPicture({ width, height, label, getPaint }: { width: number, height: number, label: string, getPaint: () => Promise<PaintMoment> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const isCalm = useCalm()

  useEffect(() => {
    let beats = 0
    let paint: PaintMoment | null = null
    let timer: ReturnType<typeof setInterval> | undefined
    let isGone = false
    const draw = () => {
      const brush = canvas.current?.getContext('2d')
      if (brush && paint)
        paint(brush, isCalm ? 0 : beats++ * BEAT, isCalm)
    }
    void getPaint().then((found) => {
      if (isGone)
        return
      paint = found
      draw()
      if (!isCalm)
        timer = setInterval(draw, BEAT * 1000)
    }).catch(() => {
      // No picture. Every word is still here.
    })
    return () => {
      isGone = true
      clearInterval(timer)
    }
  }, [getPaint, isCalm])

  return <canvas ref={canvas} width={width} height={height} role="img" aria-label={label} className="lf-moving" style={{ '--wide': width, '--tall': height } as React.CSSProperties} />
}
