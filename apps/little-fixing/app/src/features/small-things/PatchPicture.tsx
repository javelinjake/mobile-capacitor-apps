import type { oneLine } from '@ld/little-fixing-core'
import type { PointerEvent, RefObject } from 'react'
import type { BoxSize } from '@/lib/use-box'
import { oneLine as rules } from '@ld/little-fixing-core'
import { useRef } from 'react'

type Square = oneLine.Square

/** The most a square gets, in points, however much room there is. */
const BIGGEST = 84
const EDGE = 12

/**
 * The patch: a square for each bit of it, and the line over the ones you have done. Slide along it, or tap. Sliding only
 * ever goes on by one or back by one, so a thumb that wanders does not undo it all.
 */
export function PatchPicture({ patch, line, look, names, box, ref, onPress }: {
  patch: oneLine.Patch
  line: readonly Square[]
  look: string
  /** What a square is called before it is done, and after. */
  names: { before: string, after: string }
  box: BoxSize
  ref: RefObject<HTMLDivElement | null>
  onPress: (square: Square) => void
}) {
  const { size, way } = patch
  const side = Math.min(BIGGEST, Math.floor((Math.min(box.width, box.height) - EDGE * 2) / size))
  /** Few patches fill the whole of their square, so it moves over by half of what is left, and sits in the middle. */
  const over = (along: 'x' | 'y') => {
    const all = way.map(square => square[along])
    return (size - 1 - Math.max(...all) - Math.min(...all)) / 2 * side
  }
  const grid = useRef<HTMLDivElement>(null)
  const isSliding = useRef(false)
  /** The press that is a click as well has been seen to already. */
  const hasPressed = useRef(false)

  function under({ clientX, clientY }: PointerEvent): Square {
    const { left, top } = grid.current!.getBoundingClientRect()
    return { x: Math.floor((clientX - left) / side), y: Math.floor((clientY - top) / side) }
  }
  function land(event: PointerEvent) {
    if (event.button > 0)
      return
    isSliding.current = true
    hasPressed.current = true
    onPress(under(event))
  }
  function slide(event: PointerEvent) {
    if (!isSliding.current)
      return
    const square = under(event)
    const isBackOne = line.length > 1 && rules.isSame(line.at(-2)!, square)
    const hasBeen = line.some(one => rules.isSame(one, square))
    if (isBackOne || (!hasBeen && rules.isInPatch(patch, square)))
      onPress(square)
  }
  const lift = () => {
    isSliding.current = false
  }
  const middle = ({ x, y }: Square) => `${(x + 0.5) * side},${(y + 0.5) * side}`
  const end = line.at(-1)!

  return (
    <div ref={ref} data-arrows data-haptics="none" className="lf-patch-mat grid size-full touch-none place-items-center overflow-hidden" onPointerDown={land} onPointerMove={slide} onPointerUp={lift} onPointerCancel={lift}>
      <div ref={grid} role="group" aria-label={`A patch of ${way.length} squares`} className="lf-patch relative" data-look={look} style={{ width: side * size, height: side * size, translate: `${over('x')}px ${over('y')}px` }}>
        {way.toSorted((one, other) => one.y - other.y || one.x - other.x).map((square) => {
          const isDone = line.some(one => rules.isSame(one, square))
          const isEnd = rules.isSame(end, square)
          return (
            <button
              key={`${square.x} ${square.y}`}
              type="button"
              aria-label={`Row ${square.y + 1}, square ${square.x + 1}, ${isDone ? names.after : names.before}${isEnd ? ', where you are' : ''}`}
              className="lf-patch-square"
              data-done={isDone || undefined}
              style={{ left: square.x * side, top: square.y * side, width: side, height: side }}
              onClick={() => {
                if (!hasPressed.current)
                  onPress(square)
                hasPressed.current = false
              }}
            />
          )
        })}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0" width={side * size} height={side * size}>
          <polyline className="lf-patch-line" points={line.map(middle).join(' ')} strokeWidth={side / 6} />
          <circle className="lf-patch-end" cx={(end.x + 0.5) * side} cy={(end.y + 0.5) * side} r={side / 5} />
        </svg>
      </div>
    </div>
  )
}
