import type { ShapeState, Square } from '@ld/little-fixing-core'
import type { Stroke } from './plan'
import type { Held } from './use-hold-up'
import { ACROSS, isYours, shownOf, THERE } from '@ld/little-fixing-core'
import { useLayoutEffect, useMemo } from 'react'
import { MatCanvas } from '../MatCanvas'
import { useMat } from '../use-mat'
import { createShapePainter } from './paint-shape'
import { planShape } from './plan'
import { useStroke } from './use-stroke'
import { clueWords, drawnWords } from './words'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 400 }

/**
 * The squared paper, and what there is to go on beside it. The squares are real buttons laid over the picture, one of them
 * at a time in the way of the keyboard, and a finger goes over all of them at once.
 */
export function ShapePicture({ state, lit, held, stroke, onStroke, onDraw }: {
  state: ShapeState
  lit: readonly Square[]
  held: Held
  stroke: Stroke | null
  onStroke: (stroke: Stroke | null) => void
  onDraw: (stroke: Stroke) => void
}) {
  const mat = useMat(ORDINARY)
  const { width, height, pixel, brush } = mat
  const { drawing, rows } = state
  const shown = useMemo(() => shownOf(drawing), [drawing])
  const plan = useMemo(() => planShape(width, height, shown), [width, height, shown])
  const paint = useMemo(() => createShapePainter(plan, shown), [plan, shown])
  const isFull = ({ across, down }: Square) => rows[down]?.[across] === THERE
  // The half that is still there cannot be rubbed out, so starting from it goes on filling in.
  const isRubbing = (square: Square) => isFull(square) && isYours(state, square)
  const { grid, at, handlers, press } = useStroke({ square: plan.square, pixel, isFull: isRubbing, stroke, onStroke, onDraw })

  useLayoutEffect(() => {
    const on = brush()
    if (on)
      paint(on, { rows, lit: stroke ? [] : lit, stroke, held })
  }, [brush, paint, rows, lit, stroke, held])

  const isLit = (square: Square) => lit.some(({ across, down }) => across === square.across && down === square.down)
  const aloud = (square: Square) => {
    const is = isFull(square) ? 'there' : 'empty'
    const extra = !isYours(state, square) ? ', still there from before' : isLit(square) ? ', lit' : ''
    return `Row ${square.down + 1}, square ${square.across + 1}: ${is}${extra}`
  }
  const across = Array.from({ length: ACROSS }, (_, index) => index)
  return (
    <div ref={mat.box} data-testid="shape" className="relative size-full overflow-hidden">
      <MatCanvas mat={mat} />
      <p className="sr-only">{`${clueWords(state)} You have drawn: ${drawnWords(state)}`}</p>
      <div
        ref={grid}
        role="grid"
        aria-label="Squared paper, ten by ten. Press one corner and then the other."
        className="lf-squares"
        style={{ left: plan.x * pixel, top: plan.y * pixel, width: plan.square * ACROSS * pixel, height: plan.square * ACROSS * pixel }}
        {...handlers}
      >
        {across.map(down => (
          <div key={down} role="row" className="contents">
            {across.map((square) => {
              const here = { across: square, down }
              const isAt = at.across === square && at.down === down
              return (
                <button
                  key={square}
                  type="button"
                  role="gridcell"
                  data-haptics="none"
                  data-square={`${square},${down}`}
                  tabIndex={isAt ? 0 : -1}
                  aria-label={aloud(here)}
                  aria-selected={isFull(here)}
                  onClick={event => press(event, here)}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
