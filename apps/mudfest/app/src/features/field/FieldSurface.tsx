import type { FieldEvent, KitType, Weekend } from '@ld/mudfest-core'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { FloaterKind } from './floats'
import type { FestivalView } from '@/lib/game/festival'
import type { Picture, RouteEnd } from '@/lib/world'
import { Floaters } from '@ld/game'
import { GH, GW, KIT, stallAt, tipsAway, whatIsAt, whyNot } from '@ld/mudfest-core'
import { useCallback, useEffect, useRef } from 'react'
import { playSound, wakeSound } from '@/lib/audio'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { floatFor, FLOATS } from './floats'

/** A finger that has gone this far, in pixels, is drawing and not tapping. */
const DRAWING_PX = 12
/** How far apart the points of a line are kept, in squares. */
const POINT_EVERY = 0.35

interface Finger {
  id: number
  x: number
  y: number
}

/** What the one finger that is down is doing. */
type Doing
  = | { kind: 'nothing' }
    /** Has pulled somebody out, and pulls out anybody else it is dragged over. */
    | { kind: 'pulling' }
    | { kind: 'drawing', from: Finger, line: [number, number][], far: boolean }
    | { kind: 'placing', square: [number, number] | null }
    | { kind: 'boarding', last: [number, number] | null }

const clamp = (value: number, most: number) => Math.min(most, Math.max(0, value))

function endOf(w: Weekend, [x, y]: readonly [number, number]): RouteEnd {
  if (stallAt(w, Math.floor(x), Math.floor(y))?.type === 'slide')
    return 'slide'
  return tipsAway(x, y) ? 'hedge' : 'heap'
}

/** The square a thing of this size goes on when a finger points at the middle of it. */
function squareFor(type: KitType, [x, y]: readonly [number, number]): [number, number] {
  const { w, h } = KIT[type]
  return [clamp(Math.round(x - w / 2), GW - w), clamp(Math.round(y - h / 2), GH - h)]
}

/**
 * The whole field is the control. With the gates open: tap a sign and a crew goes, tap somebody stuck and they pop out, drag
 * and the tractor follows, tap the mud and it splats. While setting up: put things down, drag boards, tap to send back. Two
 * fingers look closer, always. Everything happens when the finger lands, not when it lifts.
 */
export function FieldSurface({ view, picture, still }: { view: FestivalView, picture: Picture | null, still: boolean }) {
  const { weekend, place, tool, straw } = view
  const fingers = useRef(new Map<number, Finger>())
  const doing = useRef<Doing>({ kind: 'nothing' })
  const surface = useRef<HTMLDivElement>(null)
  const cursor = useRef<[number, number]>([7, 12])
  const floaters = useRef<Floaters<FloaterKind> | null>(null)
  const layer = useCallback((element: HTMLDivElement | null) => {
    if (!element)
      return
    const made = new Floaters(element, FLOATS)
    floaters.current = made
    return () => {
      floaters.current = null
      made.dispose()
    }
  }, [])

  // Words over the field, where the thing happened.
  useEffect(() => {
    if (!picture || place !== 'live')
      return
    return festival.watch((event: FieldEvent) => {
      const float = weekend && floatFor(event, weekend)
      if (float)
        floaters.current?.show(...picture.screenAt(float.x, float.y, float.high), float.text, float.kind, still)
    })
  }, [picture, place, weekend, still])

  const stop = () => {
    doing.current = { kind: 'nothing' }
    picture?.setLine(null)
    picture?.hideGhost()
  }

  // A trouble, a pause or a new screen takes whatever is in hand away.
  const busy = weekend?.asking !== -1 || view.paused
  useEffect(() => () => {
    doing.current = { kind: 'nothing' }
    picture?.setLine(null)
    picture?.hideGhost()
  }, [picture, place, busy, tool])

  if (!weekend || !picture || (place !== 'live' && place !== 'build'))
    return <div ref={layer} className="mf-floats" aria-hidden="true" />

  const fieldAt = (event: { clientX: number, clientY: number }): [number, number] => {
    const box = surface.current!.getBoundingClientRect()
    return picture.fieldAt(event.clientX - box.left, event.clientY - box.top)
  }

  const ghostAt = (square: [number, number] | null) => {
    if (square)
      picture.showGhost(tool, ...square, whyNot(weekend, tool, ...square) === null)
    else
      picture.hideGhost()
  }

  const put = (square: [number, number], quietly = false) => {
    const fits = festival.place(...square, quietly)
    if (fits) {
      playSound(tool === 'boards' ? 'board' : 'put')
      haptics.tick(tool === 'boards' ? 'light' : 'medium')
    }
    else if (!quietly) {
      playSound('no')
      haptics.buzz('error')
    }
    return fits
  }

  const board = (spot: [number, number]) => {
    const square: [number, number] = [Math.floor(spot[0]), Math.floor(spot[1])]
    const last = doing.current.kind === 'boarding' ? doing.current.last : null
    if (last && last[0] === square[0] && last[1] === square[1])
      return
    doing.current = { kind: 'boarding', last: square }
    put(square, last !== null)
  }

  const layOut = (spot: [number, number]) => {
    const [gx, gy] = [Math.floor(spot[0]), Math.floor(spot[1])]
    if (festival.takeBack(gx, gy)) {
      playSound('back')
      haptics.tick('light')
      doing.current = { kind: 'nothing' }
      return
    }
    if (tool === 'boards') {
      board(spot)
      return
    }
    const square = squareFor(tool, spot)
    doing.current = { kind: 'placing', square }
    ghostAt(square)
  }

  const touch = (spot: [number, number], finger: Finger) => {
    if (straw) {
      if (festival.throwStraw(...spot)) {
        playSound('sent')
        haptics.tick('medium')
      }
      return
    }
    const touched = whatIsAt(weekend, ...spot, picture.signsAbove)
    if (touched?.kind === 'job') {
      const sent = festival.sendCrew(touched.id)
      playSound(sent ? 'sent' : 'no')
      haptics.tick(sent ? 'medium' : 'light')
      doing.current = { kind: 'nothing' }
      return
    }
    if (touched?.kind === 'stuck') {
      festival.pull(touched.id)
      doing.current = { kind: 'pulling' }
      return
    }
    if (touched?.kind === 'mud')
      festival.splat(...spot, touched.amount)
    doing.current = { kind: 'drawing', from: finger, line: [spot], far: false }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    wakeSound()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const finger = { id: event.pointerId, x: event.clientX, y: event.clientY }
    fingers.current.set(event.pointerId, finger)
    if (fingers.current.size > 1) {
      // Two fingers are looking, not doing: a line half drawn is dropped, not driven.
      stop()
      return
    }
    if (place === 'build')
      layOut(fieldAt(event))
    else if (!busy)
      touch(fieldAt(event), { ...finger })
  }

  const drag = (event: PointerEvent, state: Doing) => {
    const spot = fieldAt(event)
    if (state.kind === 'placing') {
      // Off the edge of the field is a way to change your mind.
      state.square = spot[0] < -0.7 || spot[0] > GW + 0.7 || spot[1] < 0 || spot[1] > GH + 0.7 ? null : squareFor(tool, spot)
      ghostAt(state.square)
    }
    else if (state.kind === 'boarding') {
      board(spot)
    }
    else if (state.kind === 'pulling') {
      const touched = whatIsAt(weekend, ...spot)
      if (touched?.kind === 'stuck')
        festival.pull(touched.id)
    }
    else if (state.kind === 'drawing') {
      state.far ||= Math.hypot(event.clientX - state.from.x, event.clientY - state.from.y) > DRAWING_PX
      const last = state.line.at(-1)!
      if (!state.far || Math.hypot(spot[0] - last[0], spot[1] - last[1]) < POINT_EVERY)
        return
      state.line.push([clamp(spot[0], GW), clamp(spot[1], GH)])
      picture.setLine(state.line, endOf(weekend, state.line.at(-1)!))
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const finger = fingers.current.get(event.pointerId)
    if (!finger)
      return
    if (fingers.current.size === 1) {
      drag(event, doing.current)
    }
    else {
      const [a, b] = [...fingers.current.values()] as [Finger, Finger]
      const other = a === finger ? b : a
      const before = Math.hypot(finger.x - other.x, finger.y - other.y)
      const after = Math.hypot(event.clientX - other.x, event.clientY - other.y)
      const box = event.currentTarget.getBoundingClientRect()
      picture.pinch(after / Math.max(1, before), (event.clientX - finger.x) / 2, (event.clientY - finger.y) / 2, (event.clientX + other.x) / 2 - box.left, (event.clientY + other.y) / 2 - box.top)
    }
    finger.x = event.clientX
    finger.y = event.clientY
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    fingers.current.delete(event.pointerId)
    const state = doing.current
    if (state.kind === 'placing' && state.square)
      put(state.square)
    if (state.kind === 'drawing' && state.far && state.line.length > 2) {
      if (festival.drive(state.line, endOf(weekend, state.line.at(-1)!))) {
        playSound('chug')
        haptics.tick('medium')
      }
    }
    stop()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (by) {
      event.preventDefault()
      cursor.current = [clamp(cursor.current[0] + by[0]!, GW - 1), clamp(cursor.current[1] + by[1]!, GH - 1)]
      if (place === 'build')
        ghostAt(cursor.current)
    }
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const [x, y] = cursor.current
      if (place === 'live' && !busy)
        touch([x + 0.5, y + 0.5], { id: -1, x: 0, y: 0 })
      else if (place === 'build' && !festival.takeBack(x, y))
        put(cursor.current)
      doing.current = { kind: 'nothing' }
    }
  }

  return (
    <>
      <div
        ref={surface}
        role="application"
        // The arrow keys move about the field, so it can be reached and used without a finger.
        tabIndex={0}
        aria-label={place === 'build' ? 'The field. Arrow keys to move, Enter to put something down or send it back' : 'The field. Arrow keys to move, Enter to tap'}
        className="absolute inset-0 touch-none outline-offset-[-4px]"
        data-haptics="none"
        data-testid="field"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(event) => {
          fingers.current.delete(event.pointerId)
          stop()
        }}
        onKeyDown={onKeyDown}
      />
      <div ref={layer} className="mf-floats" aria-hidden="true" />
    </>
  )
}
