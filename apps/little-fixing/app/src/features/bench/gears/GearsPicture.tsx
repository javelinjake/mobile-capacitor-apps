import type { Cog, GearsState, Knack, Peg } from '@ld/little-fixing-core'
import type { Place, Under } from './plan'
import { inTheTray, inTheWay, isAt, litPegs, pegAloud } from '@ld/little-fixing-core'
import { useCallback, useMemo, useRef } from 'react'
import { useEscape } from '../fingers'
import { MatCanvas } from '../MatCanvas'
import { useMat } from '../use-mat'
import { createGearsPainter } from './paint-gears'
import { fullSlots, nearestPeg, planGears, spotOf } from './plan'
import { useHand } from './use-hand'
import { useTurning } from './use-turning'
import { boardWords } from './words'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
/** Points across the button on a peg: a thumb’s worth. */
const PRESS = 44

/** The one in your hand: its size, and the place in the tray that it would go back to. */
export interface InHand { size: number, slot: number }

/** The board and the tray. There is a real button over every peg and every place in the tray, and a finger can drag as well. */
export function GearsPicture({ state, knack, held, isCalm, places, bumped, onHold, onTake, onPut, onBarePeg }: {
  state: GearsState
  knack: Knack
  held: InHand | null
  isCalm: boolean
  /** What has just happened and where, for anybody who cannot see it. */
  places: string
  /** The one that the last gear bumped into. */
  bumped: Cog | null
  onHold: (held: InHand | null) => void
  /** Takes the one off this peg, into your hand. */
  onTake: (gear: Cog, held: InHand) => void
  onPut: (peg: Peg, held: InHand) => void
  onBarePeg: () => void
}) {
  const mat = useMat(ORDINARY)
  const { width, height, pixel, brush } = mat
  const { board, on, turned } = state
  const plan = useMemo(() => planGears(width, height, board), [width, height, board])
  const paint = useMemo(() => createGearsPainter(plan, board), [plan, board])
  const full = useMemo(() => fullSlots(board.tray, inTheTray({ board, on })), [board, on])
  const lit = useMemo(() => litPegs(state, knack), [state, knack])
  const wanted = held === null ? lit[0]?.size : undefined
  const litSlot = wanted === undefined ? -1 : board.tray.findIndex((size, index) => size === wanted && full[index])

  function pick(from: NonNullable<Under>) {
    if (from.kind === 'slot')
      return onHold({ size: board.tray[from.index]!, slot: from.index })
    const gear = on.find(one => isAt(one, from.peg))
    if (!gear)
      return
    // It lives in the first place of its size that will be empty.
    const left = [...inTheTray({ board, on }), gear.size]
    const slot = fullSlots(board.tray, left).findIndex((isFull, index) => isFull && !full[index])
    onTake(gear, { size: gear.size, slot })
  }
  function press(target: Under) {
    if (held)
      return target?.kind === 'peg' ? onPut(target.peg, held) : target?.kind === 'slot' && target.index !== held.slot && full[target.index] ? pick(target) : onHold(null)
    if (target?.kind === 'slot' ? full[target.index] : target && on.some(gear => isAt(gear, target.peg)))
      return pick(target!)
    if (target?.kind === 'peg')
      onBarePeg()
  }

  const { at, handlers, drop, isStray } = useHand({
    plan,
    board,
    on,
    full,
    pixel,
    heldSlot: held?.slot ?? null,
    onPick: pick,
    onPress: press,
    onDrop: peg => held && peg ? onPut(peg, held) : onHold(null),
  })
  const box = useRef<HTMLDivElement>(null)
  useEscape(box, held !== null, () => {
    drop()
    onHold(null)
  })

  const over = useMemo(() => {
    const peg = held && at ? nearestPeg(plan, board, at) : null
    return peg && held ? { peg, inTheWay: inTheWay({ board, on }, { ...peg, size: held.size }) } : null
  }, [plan, board, on, held, at])
  useTurning(turned, isCalm, useCallback((ms) => {
    const canvas = brush()
    if (canvas)
      paint(canvas, { on, full, held: held && { ...held, at }, over, litPegs: lit, litSlot: litSlot < 0 ? null : litSlot, bumped, turned, ms, isCalm })
  }, [brush, paint, on, full, held, at, over, lit, litSlot, bumped, turned, isCalm]))

  const placed = ({ x, y, width: wide, height: high }: Place) => ({ left: x * pixel, top: y * pixel, width: wide * pixel, height: high * pixel })
  const isLit = (peg: Peg) => lit.some(one => isAt(one, peg))
  return (
    <div ref={mat.box} data-testid="gears" className="relative size-full overflow-hidden">
      <MatCanvas mat={mat} />
      <p className="sr-only">{boardWords(state)}</p>
      <p className="sr-only" aria-live="polite">{places}</p>
      <div ref={box} className="lf-gear-pegs" {...handlers}>
        <div role="group" aria-label="The tray">
          {board.tray.map((size, index) => {
            const isHeld = held?.slot === index
            return (
              <button
                // Two of a size are two places, and they never move.
                // eslint-disable-next-line react/no-array-index-key
                key={index}
                type="button"
                data-haptics="none"
                aria-pressed={isHeld}
                aria-label={isHeld ? `Gear of size ${size}, in your hand` : full[index] ? `Gear of size ${size}, in the tray${litSlot === index ? ', lit' : ''}` : `An empty place in the tray, for size ${size}`}
                style={placed(plan.slots[index]!)}
                onClick={event => isStray(event) || press({ kind: 'slot', index })}
              />
            )
          })}
        </div>
        <div role="group" aria-label="The board">
          {board.pegs.map((peg) => {
            const { x, y } = spotOf(plan, peg)
            return (
              <button
                key={`${peg.across},${peg.down}`}
                type="button"
                data-haptics="none"
                aria-label={`${pegAloud(state, peg)}${isLit(peg) ? ' Lit.' : ''}`}
                style={{ left: x * pixel - PRESS / 2, top: y * pixel - PRESS / 2, width: PRESS, height: PRESS }}
                onClick={event => isStray(event) || press({ kind: 'peg', peg })}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
