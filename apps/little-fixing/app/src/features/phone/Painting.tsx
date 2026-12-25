import { useLayoutEffect, useRef } from 'react'

/** Art pixels across the narrow way of a phone. A tablet gets bigger pixels, not more of them. */
const ACROSS = 195
/** On a phone, points to an art pixel. */
const LEAST_SCALE = 2

/** A painted scene that fills its box, whatever shape that is. It is painted again when the box changes. */
export function Painting({ paint, label, className }: {
  /** Sizes are in art pixels. Give the same function each time, or it is painted again for nothing. */
  paint: (width: number, height: number) => HTMLCanvasElement
  /** What is in it, for anybody who cannot see it. */
  label: string
  className: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const [outside, inside] = [box.current, canvas.current]
    if (!outside || !inside)
      return
    let last = ''
    const update = () => {
      const { offsetWidth, offsetHeight } = outside
      const size = `${offsetWidth} ${offsetHeight}`
      if (size === last || offsetWidth === 0 || offsetHeight === 0)
        return
      last = size
      const scale = Math.max(LEAST_SCALE, Math.round(Math.min(offsetWidth, offsetHeight) / ACROSS))
      const art = paint(Math.ceil(offsetWidth / scale), Math.ceil(offsetHeight / scale))
      inside.width = art.width
      inside.height = art.height
      inside.style.width = `${art.width * scale}px`
      inside.style.height = `${art.height * scale}px`
      inside.getContext('2d')?.drawImage(art, 0, 0)
    }
    update()
    if (!('ResizeObserver' in window))
      return
    const observer = new ResizeObserver(update)
    observer.observe(outside)
    return () => observer.disconnect()
  }, [paint])

  return (
    <div ref={box} role="img" aria-label={label} className={`overflow-hidden ${className}`}>
      <canvas ref={canvas} className="lf-painting" />
    </div>
  )
}
