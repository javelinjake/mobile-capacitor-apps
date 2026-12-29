import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

/** Somewhere a thing can be let go: a space on the stall, or a customer. */
export type Target = { kind: 'space', at: number } | { kind: 'customer', place: number }

/** How far a finger moves before it is a drag and not a tap. */
const FAR_ENOUGH = 12
/** A click straight after letting go belongs to the drag. */
const JUST_NOW = 80

const targetSelector = '[data-space], [data-customer]'

function targetAt(x: number, y: number): Target | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>(targetSelector)
  if (!element)
    return null
  const { space, customer } = element.dataset
  return space !== undefined ? { kind: 'space', at: Number(space) } : { kind: 'customer', place: Number(customer) }
}

const isSameTarget = (a: Target | null, b: Target | null) => a === b || (a !== null && b !== null && a.kind === b.kind && ('at' in a ? a.at : a.place) === ('at' in b ? b.at : b.place))

export interface Drag {
  /** The space whose thing is in the air. */
  from: number | null
  over: Target | null
  /** Goes on what is drawn under the finger. It is moved without drawing the screen again. */
  ghost: RefObject<HTMLDivElement | null>
  press: (at: number, event: ReactPointerEvent) => void
  /** Whether the click that has just come is only the end of a drag. */
  wasDrag: () => boolean
}

/** Picking things up and dropping them. Everything it does can be done by tapping instead. */
export function useDrag(onDrop: (from: number, target: Target) => void, onLift: (at: number) => void): Drag {
  const [from, setFrom] = useState<number | null>(null)
  const [over, setOver] = useState<Target | null>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const ended = useRef(-JUST_NOW)
  const stop = useRef<(() => void) | null>(null)
  const latest = useRef({ onDrop, onLift })
  useEffect(() => {
    latest.current = { onDrop, onLift }
  })
  useEffect(() => () => stop.current?.(), [])

  const press = useCallback((at: number, down: ReactPointerEvent) => {
    if (!down.isPrimary || down.button !== 0)
      return
    stop.current?.()
    const { pointerId, clientX: startX, clientY: startY } = down
    let isDragging = false
    let target: Target | null = null

    function place(x: number, y: number) {
      if (ghost.current)
        ghost.current.style.transform = `translate(${x}px, ${y}px)`
    }

    function move(event: PointerEvent) {
      if (event.pointerId !== pointerId)
        return
      const { clientX: x, clientY: y } = event
      if (!isDragging) {
        if (Math.hypot(x - startX, y - startY) < FAR_ENOUGH)
          return
        isDragging = true
        setFrom(at)
        latest.current.onLift(at)
      }
      place(x, y)
      const now = targetAt(x, y)
      if (!isSameTarget(now, target)) {
        target = now
        setOver(now)
      }
    }

    function finish(event: PointerEvent, isDropped: boolean) {
      if (event.pointerId !== pointerId)
        return
      stop.current?.()
      if (!isDragging)
        return
      ended.current = performance.now()
      const landed = targetAt(event.clientX, event.clientY)
      if (isDropped && landed)
        latest.current.onDrop(at, landed)
    }
    const up = (event: PointerEvent) => finish(event, true)
    const cancel = (event: PointerEvent) => finish(event, false)

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    stop.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      stop.current = null
      setFrom(null)
      setOver(null)
    }
    // Where it starts, for the first time it is drawn.
    requestAnimationFrame(() => place(startX, startY))
  }, [])

  const wasDrag = useCallback(() => performance.now() - ended.current < JUST_NOW, [])
  return { from, over, ghost, press, wasDrag }
}
