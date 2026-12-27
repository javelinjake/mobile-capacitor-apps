import type { MouseEvent, PointerEvent } from 'react'
import type { TakingApart } from './use-bits'
import { apart, kerbWords } from '@ld/little-fixing-core'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { useBox } from '@/lib/use-box'
import { BITS } from '@/world/art/apart'
import { createMatPainter } from './paint-mat'
import { filledBy, fitMat, SHEET, sizesOf } from './plan'
import { capital } from './words'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
/** A thumb is never as near as it thinks it is. In points. */
const NEAR = 22
/** Milliseconds. Two taps closer together than this are one finger that has not noticed yet that there is nothing left to take off. */
const DOUBLE = 400
/** These start to come the moment you touch them. Anything else can be dragged. */
const AT_ONCE: readonly apart.Kind[] = ['screw', 'clip', 'bee', 'water']
const dots = () => typeof window === 'undefined' ? 1 : Math.max(1, window.devicePixelRatio || 1)

/**
 * The thing on the mat, with every bit that is off laid out beside it. Tap a bit, or drag it. Each one you can see is a
 * button as well, for a keyboard and for somebody who is listening.
 */
export function Mat({ thing, bits: { pulls, motion, tug }, chosen, isShown, isCalm, onChoose, onFailed }: {
  thing: apart.Thing
  bits: TakingApart
  /** Where the arrow keys have got to. */
  chosen: string | null
  /** Somebody is using them, so it is drawn round. */
  isShown: boolean
  isCalm: boolean
  onChoose: (id: string) => void
  /** Everything else is off, and you want a look at the bit in the middle. */
  onFailed: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const art = BITS[thing.id]!
  const filled = useMemo(() => filledBy(thing, art.base(SHEET.width, SHEET.height)), [thing, art])
  const { plan, pixel } = useMemo(() => fitMat(sizesOf(thing, art), filled, wide, high, dots()), [thing, art, filled, wide, high])
  const painter = useMemo(() => createMatPainter(thing, art, plan), [thing, art, plan])
  const isFound = apart.isInBits(thing, pulls)
  /** Whatever is left over of the mat, once every pixel is the same size. */
  const edge = { x: Math.floor((wide - plan.width * pixel) / 2), y: Math.floor((high - plan.height * pixel) / 2) }

  const frame = useRef(0)
  const paint = useCallback(() => {
    cancelAnimationFrame(frame.current)
    const { isBusy, ...moving } = motion.look()
    const brush = canvas.current?.getContext('2d')
    if (brush) {
      brush.imageSmoothingEnabled = false
      painter.paint(brush, pulls, moving, { isCalm, isFound })
    }
    // Only for as long as something is moving.
    if (isBusy)
      frame.current = requestAnimationFrame(paint)
  }, [motion, painter, pulls, isCalm, isFound])
  useLayoutEffect(() => {
    paint()
    return () => cancelAnimationFrame(frame.current)
  }, [paint])
  useEffect(() => motion.onChange(paint), [motion, paint])

  const lastDown = useRef(-DOUBLE)
  const held = useRef<{ id: string, x: number, y: number } | null>(null)
  function onDown(event: PointerEvent<HTMLElement>) {
    if (event.button > 0)
      return
    // The keyboard stays where it was.
    event.preventDefault()
    haptics.tick('light')
    const isDouble = event.timeStamp - lastDown.current < DOUBLE
    lastDown.current = event.timeStamp
    if (isFound)
      return isDouble ? undefined : onFailed()
    const { left, top } = event.currentTarget.getBoundingClientRect()
    const id = painter.touched(pulls, (event.clientX - left - edge.x) / pixel, (event.clientY - top - edge.y) / pixel, NEAR / pixel)
    const piece = thing.pieces.find(one => one.id === id)
    if (!id)
      return
    if (!piece || AT_ONCE.includes(piece.kind) || !apart.isFree(thing, pulls, id))
      return tug(id)
    held.current = { id, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  function onMove(event: PointerEvent) {
    if (held.current)
      motion.drag({ id: held.current.id, x: (event.clientX - held.current.x) / pixel, y: (event.clientY - held.current.y) / pixel })
  }
  /**
   * From a keyboard, the A button, or whatever is reading the page out. None of those counts how many times it clicked, and a
   * finger does: the picture has seen to that already, as it came down.
   */
  function onClick(id: string, { detail }: MouseEvent) {
    if (detail > 0)
      return
    haptics.tick('light')
    return id === apart.FAILED ? onFailed() : tug(id)
  }
  /** Wherever you let go of it, it goes to its own place. */
  function onUp() {
    const { current } = held
    held.current = null
    if (current)
      tug(current.id)
  }
  function onCancel() {
    held.current = null
    motion.drag(null)
  }

  const placed = ([x, y, width, height]: apart.Box) => ({
    left: edge.x + (plan.thing.x + x * plan.large) * pixel,
    top: edge.y + (plan.thing.y + y * plan.large) * pixel,
    width: width * plan.large * pixel,
    height: height * plan.large * pixel,
  })
  const nameOf = ({ name }: apart.Piece) => name

  return (
    <div
      ref={box}
      data-testid="apart"
      data-arrows
      data-haptics="none"
      className="relative size-full touch-none overflow-hidden"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
    >
      <canvas ref={canvas} width={plan.width} height={plan.height} aria-hidden="true" className="lf-bench absolute" style={{ left: edge.x, top: edge.y, width: plan.width * pixel, height: plan.height * pixel }} />
      <ul aria-label={capital(thing.name)}>
        {isFound
          ? (
              <li>
                <button type="button" data-piece={apart.FAILED} className="lf-piece" style={placed(thing.failed.at)} onClick={event => onClick(apart.FAILED, event)}>
                  <span className="sr-only">{`${capital(thing.failed.name)}. Have a closer look.`}</span>
                </button>
              </li>
            )
          : apart.inSight(thing, pulls).toReversed().map((piece) => {
              const at = apart.whereItIs(piece, pulls)
              return (
                <li key={piece.id}>
                  <button
                    type="button"
                    data-piece={piece.id}
                    data-main={chosen === piece.id || undefined}
                    data-chosen={(isShown && chosen === piece.id) || undefined}
                    className="lf-piece"
                    style={placed(at)}
                    onFocus={() => onChoose(piece.id)}
                    onClick={event => onClick(piece.id, event)}
                  >
                    <span className="sr-only">{kerbWords.aloud(piece.name, at, apart.onTopOf(thing, pulls, piece.id).map(nameOf))}</span>
                  </button>
                </li>
              )
            })}
      </ul>
    </div>
  )
}
