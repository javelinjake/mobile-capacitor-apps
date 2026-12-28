import type { ColourId, Loop } from '@ld/one-lap-core'
import { CARS, startCar } from '@ld/one-lap-core'
import { useEffect, useRef } from 'react'
import { paintScene, readPaints, roadOf } from './paint'

/** The car on the line of a track, not moving: behind the lesson on steering. */
export function RoadStill({ loop, colour, className = '' }: { loop: Loop, colour: ColourId, className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    const pen = element?.getContext('2d')
    if (!element || !pen)
      return
    const { x, y, hx, hy } = startCar(loop, CARS.normal)
    const road = roadOf(loop)
    const paint = () => {
      const { clientWidth: width, clientHeight: height } = element
      Object.assign(element, { width: width * 2, height: height * 2 })
      const car = { place: { x, y, hx, hy }, colour, hasGoldWing: false, opacity: 1, vx: 0, vy: 0 }
      paintScene(pen, readPaints(), { road, marks: [], car, ghosts: [], view: 'turning', turned: Math.atan2(hy, hx) }, width, height, 2, false)
    }
    paint()
    const resized = new ResizeObserver(paint)
    resized.observe(element)
    return () => resized.disconnect()
  }, [loop, colour])

  return <canvas ref={canvas} role="img" aria-label="Your car on the start line" className={`block size-full ${className}`} />
}
