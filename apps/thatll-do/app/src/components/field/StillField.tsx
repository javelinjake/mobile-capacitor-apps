import type { DogId, Field, Flock } from '@ld/thatll-do-core'
import { useLayoutEffect, useRef } from 'react'
import { COATS } from '@/config/theme.config'
import { useSettings } from '@/lib/save/game'
import { createPainter, dotsPerPixel } from './painter'
import { useRoom } from './use-room'

/**
 * A field with nothing moving in it, behind Home and other screens. It is a picture: nothing on it can be pressed.
 * `middle` is the class that says where on the screen the field itself goes.
 */
export function StillField({ field, flock, dog, middle: where = 'inset-0' }: { field: Field, flock: Flock, dog: DogId, middle?: string }) {
  const { stage, middle, room } = useRoom()
  const { outline } = useSettings()
  const canvas = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    if (!canvas.current || !room)
      return
    const painter = createPainter(canvas.current, { field, flock, look: { coat: COATS[dog], outline, ring: false } })
    painter.resize(room, dotsPerPixel())
    painter.paint({ seconds: 0, dusk: 0 })
  }, [field, flock, dog, outline, room])

  return (
    <div ref={stage} aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <canvas ref={canvas} className="block h-full w-full" />
      <div ref={middle} className={`pointer-events-none absolute ${where}`} />
    </div>
  )
}
