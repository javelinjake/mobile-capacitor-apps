import { useEffect, useRef } from 'react'
import { createFilm, MOST } from './film'

/** Art pixels across the narrow way of a phone, as on the title page. */
const ACROSS = 195
/** Thirty pictures a second is plenty for a light going round, and half the work. */
const FRAME = 1 / 30
/** Coming back to the app is not a leap forward. */
const LONGEST = 0.1

/** The light coming back on, painted as it happens. It stops when the page goes, and rests when the app is out of sight. */
export function EndingPicture({ shot, isCalm, label }: { shot: number, isCalm: boolean, label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const now = useRef({ shot, isCalm })
  useEffect(() => {
    now.current = { shot, isCalm }
  }, [shot, isCalm])

  useEffect(() => {
    const [outside, inside] = [box.current, canvas.current]
    if (!outside || !inside)
      return
    let film: ReturnType<typeof createFilm> | null = null
    let scale = 2
    let size = ''
    let last = 0
    let frame = 0

    // Turning the phone paints it again the new way round, and carries on with the same words.
    const measure = () => {
      const { offsetWidth, offsetHeight } = outside
      if (size === `${offsetWidth} ${offsetHeight}`)
        return
      size = `${offsetWidth} ${offsetHeight}`
      scale = Math.max(2, Math.round(Math.min(offsetWidth, offsetHeight) / ACROSS), Math.ceil(offsetHeight / MOST.height), Math.ceil(offsetWidth / MOST.width))
      inside.width = Math.max(1, Math.ceil(offsetWidth / scale))
      inside.height = Math.max(1, Math.ceil(offsetHeight / scale))
      inside.style.width = `${inside.width * scale}px`
      inside.style.height = `${inside.height * scale}px`
      film = createFilm(inside)
    }
    const step = (time: number) => {
      frame = requestAnimationFrame(step)
      const seconds = (time - last) / 1000
      if (last > 0 && seconds < FRAME * 0.9)
        return
      measure()
      const { zoom, about } = film!.draw(now.current.shot, last > 0 ? Math.min(LONGEST, seconds) : 0, now.current.isCalm)
      last = time
      inside.style.transformOrigin = `${about.x * scale}px ${about.y * scale}px`
      inside.style.transform = zoom === 1 ? 'none' : `scale(${zoom})`
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div ref={box} role="img" aria-label={label} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvas} className="lf-painting" />
    </div>
  )
}
