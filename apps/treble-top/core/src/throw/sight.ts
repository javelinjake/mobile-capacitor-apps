import type { Point } from '../board/types'
import type { Flick, TimedPoint } from './types'
import { distance } from '../board/board'
import { SIGHT, THROW } from '../numbers'
import { readFlick } from './flick'

/** A finger on the board: the path it has taken, and where the sight has been because of it. */
export interface Hold { path: readonly TimedPoint[], trail: readonly TimedPoint[] }

export function aimOf(hold: Hold): Point {
  const { x, y } = hold.trail.at(-1)!
  return { x, y }
}

export function takeHold(aim: Point, finger: TimedPoint): Hold {
  return { path: [finger], trail: [{ ...aim, t: finger.t }] }
}

function keepOnTheBoard(point: Point): Point {
  const out = distance(point)
  const share = out > SIGHT.furthest ? SIGHT.furthest / out : 1
  return { x: point.x * share, y: point.y * share }
}

/** Moves the sight with a slow finger. A quick one is a throw starting, so the sight stays put. */
export function moveHold(hold: Hold, finger: TimedPoint): Hold {
  const last = hold.path.at(-1)!
  const path = [...hold.path, finger].slice(-SIGHT.keep)
  const dx = finger.x - last.x
  const dy = finger.y - last.y
  if (Math.hypot(dx, dy) / Math.max(1, finger.t - last.t) > SIGHT.slideSpeed)
    return { path, trail: hold.trail }
  const aim = aimOf(hold)
  const moved = keepOnTheBoard({
    x: aim.x + dx / SIGHT.pixelsPerMm * SIGHT.gain,
    y: aim.y + dy / SIGHT.pixelsPerMm * SIGHT.gain,
  })
  return { path, trail: [...hold.trail, { ...moved, t: finger.t }].slice(-SIGHT.keep) }
}

/**
 * The finger has lifted. Null when it was not a throw: a tap, a wobble, or a finger that had already stopped. The aim is
 * where the sight was a moment before, because the start of a flick is slow enough to drag it.
 */
export function letGo(hold: Hold, at: number): { aim: Point, flick: Flick } | null {
  const hadStopped = at - hold.path.at(-1)!.t >= THROW.readMs
  const flick = hadStopped ? null : readFlick(hold.path)
  if (!flick)
    return null
  const { x, y } = hold.trail.findLast(spot => at - spot.t >= SIGHT.lookBackMs) ?? hold.trail[0]!
  return { aim: { x, y }, flick }
}

/** Arrow keys. */
export function nudge(aim: Point, across: number, down: number): Point {
  const keep = (value: number) => Math.min(SIGHT.keyFurthest, Math.max(-SIGHT.keyFurthest, value))
  return { x: keep(aim.x + across * SIGHT.keyStep), y: keep(aim.y + down * SIGHT.keyStep) }
}
