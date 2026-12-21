import type { DrawnStroke } from '@ld/game'
import type { DrawingLimits, Stroke } from '@ld/roomsnug-core'
import type { OwnStroke } from '@/lib/doodle/strokes'
import { makeStroke, strokesProblem } from '@ld/roomsnug-core'
import { useToast } from '@ld/ui'
import { useRef, useState } from 'react'
import { penStroke } from '@/lib/doodle/strokes'

/**
 * This phone's strokes for one drawing turn, with the pen and size in use. A stroke that would take the drawing past
 * the game's limits is refused with a message, so what is sent is always accepted. `latest` is for the send at the
 * deadline, which runs after the last render.
 */
export function useOwnStrokes(limits: DrawingLimits) {
  const toast = useToast()
  const [mine, setMine] = useState<OwnStroke[]>([])
  const [pen, setPen] = useState(0)
  const [size, setSize] = useState(1)
  const latest = useRef(mine)
  latest.current = mine
  const pack = (strokes: OwnStroke[]): Stroke[] => strokes.map(stroke => makeStroke(stroke.points, stroke.pen, stroke.width, limits))

  return {
    mine,
    drawn: mine.map(penStroke),
    pen,
    size,
    setPen,
    setSize,
    undo: () => setMine(current => current.slice(0, -1)),
    /** What the pad reports after a stroke: its last stroke is the new one. */
    add(next: DrawnStroke[]) {
      const added = next.at(-1)
      if (!added)
        return
      const grown = [...mine, { points: added.points.map(([x, y]): [number, number] => [x, y]), pen, width: size }]
      if (strokesProblem(pack(grown), limits))
        toast.push('That drawing is full. Tap Done.', 'info')
      else
        setMine(grown)
    },
    /** The strokes as they are now, ready to send. */
    packed: () => pack(latest.current),
  }
}
