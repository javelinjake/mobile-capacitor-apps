import { useEffect, useRef } from 'react'

/** Art pixels across the narrow way of a phone, as on the title page. */
const ACROSS = 195
/** Thirty pictures a second is plenty for a light going round, and half the work. */
const FRAME = 1 / 30
/** Coming back to the app is not a leap forward. */
const LONGEST = 0.1

/** Something that paints itself on one small canvas, a moment at a time. Let go of it and everything it painted goes too. */
export interface Film<Shot> {
  /** Draws the next moment of a shot, `seconds` after the last. Says how much bigger than life to show it, and about where. */
  draw: (shot: Shot, seconds: number, isCalm: boolean) => { zoom: number, about: { x: number, y: number } }
}

export interface FilmProps<Shot> {
  shot: Shot
  isCalm: boolean
  /** What is in the picture, for anybody who cannot see it. */
  label: string
  createFilm: (canvas: HTMLCanvasElement) => Film<Shot>
  /** Art pixels. A view is never bigger than this. */
  most: { width: number, height: number }
}

/** A film over the whole screen, painted as it happens. It stops when the page goes, and rests when the app is out of sight. */
export function FilmPicture<Shot>({ shot, isCalm, label, createFilm, most }: FilmProps<Shot>) {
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
    let film: Film<Shot> | null = null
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
      scale = Math.max(2, Math.round(Math.min(offsetWidth, offsetHeight) / ACROSS), Math.ceil(offsetHeight / most.height), Math.ceil(offsetWidth / most.width))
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
  }, [createFilm, most])

  return (
    <div ref={box} role="img" aria-label={label} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvas} className="lf-painting" />
    </div>
  )
}
