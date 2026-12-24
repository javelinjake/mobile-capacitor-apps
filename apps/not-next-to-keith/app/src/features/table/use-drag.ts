import type { Person } from '@ld/not-next-to-keith-core'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type { Point } from '@/components/table/geometry'
import { GAME } from '@ld/not-next-to-keith-core'
import { useEffect, useRef, useState } from 'react'
import { BOARD, nearestChair } from '@/components/table/geometry'

/** A finger has to travel this far before it is a drag and not a wobbly tap. */
const DRAG_AFTER = 9
/** Holding still this long on an empty chair opens the pencil. */
const HOLD_MS = 450

/** Somebody in the air: who, where the finger is on the screen, and the chair they would land in. */
export interface Dragging { person: Person, finger: Point, over: number | null }

interface Press {
  pointer: number
  person: Person | null
  from: Point
  hold?: ReturnType<typeof setTimeout>
}

export interface DragOptions {
  board: RefObject<HTMLElement | null>
  seats: number
  onPickUp: (person: Person) => void
  /** Let go. `chair` is null when it was not near one; `below` is true when it was off the bottom of the table. */
  onDrop: (person: Person, chair: number | null, below: boolean) => void
}

/** From the screen to the table's own measurements, which are 390 across whatever size it is drawn. */
function onTheTable(board: HTMLElement, at: Point): Point {
  const box = board.getBoundingClientRect()
  const scale = box.width / BOARD.width
  return { x: (at.x - box.left) / scale, y: (at.y - box.top) / scale }
}

/**
 * Dragging, with pointer events: one path for a finger, a mouse and a pen. `press` goes on every guest and chair. A
 * press that never moves is left alone, so the button underneath still gets its ordinary click, and a keyboard or a
 * switch works the same way as a tap.
 */
export function useDrag({ board, seats, onPickUp, onDrop }: DragOptions) {
  const [dragging, setDragging] = useState<Dragging | null>(null)
  const press = useRef<Press | null>(null)
  /** A drag or a hold ends with a click the browser sends anyway. It is swallowed once. */
  const swallow = useRef(false)

  function where(at: Point): { chair: number | null, below: boolean } {
    if (!board.current)
      return { chair: null, below: false }
    const point = onTheTable(board.current, at)
    return { chair: nearestChair(point, seats, GAME.dropDistance), below: point.y > BOARD.height }
  }

  function letGo() {
    clearTimeout(press.current?.hold)
    press.current = null
    setDragging(null)
  }

  // A press can end because the phone takes over (a call, a system gesture). Whoever was in the air goes back.
  useEffect(() => () => clearTimeout(press.current?.hold), [])

  function begin(event: ReactPointerEvent<HTMLElement>, person: Person | null, onHold?: () => void) {
    if (!event.isPrimary || event.button !== 0)
      return
    swallow.current = false
    // From here every move comes to this button, however fast the mouse leaves it. A finger does this by itself.
    if (person)
      event.currentTarget.setPointerCapture(event.pointerId)
    press.current = { pointer: event.pointerId, person, from: { x: event.clientX, y: event.clientY } }
    if (onHold) {
      press.current.hold = setTimeout(() => {
        swallow.current = true
        press.current = null
        onHold()
      }, HOLD_MS)
    }
  }

  function move(event: ReactPointerEvent<HTMLElement>) {
    const current = press.current
    if (!current || current.pointer !== event.pointerId)
      return
    const at = { x: event.clientX, y: event.clientY }
    const hasMoved = Math.hypot(at.x - current.from.x, at.y - current.from.y) > DRAG_AFTER
    if (!dragging && !hasMoved)
      return
    clearTimeout(current.hold)
    if (!current.person)
      return
    if (!dragging) {
      swallow.current = true
      onPickUp(current.person)
    }
    setDragging({ person: current.person, finger: at, over: where(at).chair })
  }

  function end(event: ReactPointerEvent<HTMLElement>) {
    const current = press.current
    if (!current || current.pointer !== event.pointerId)
      return
    const wasDragging = dragging
    letGo()
    if (!wasDragging)
      return
    const { chair, below } = where(wasDragging.finger)
    onDrop(wasDragging.person, chair, below)
  }

  /** The handlers for one guest or chair. `onHold` runs when an empty chair is held. */
  function pressable(person: Person | null, onTap: () => void, onHold?: () => void) {
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLElement>) => begin(event, person, onHold),
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: letGo,
      onClick: () => {
        if (!swallow.current)
          onTap()
        swallow.current = false
      },
    }
  }

  return { dragging, pressable }
}
