import type { Point } from '../board/types'
import type { Flick, TimedPoint } from './types'
import { distance } from '../board/board'
import { SIGHT, THROW } from '../numbers'
import { readFlick } from './flick'

/**
 * A finger on the board: the path it has taken, and where the sight has been because of it. The sight is locked, so that
 * a flick can’t move it, until the finger is clearly sliding.
 */
export interface Hold {
  path: readonly TimedPoint[]
  trail: readonly TimedPoint[]
  isSliding: boolean
  /** Where the finger last rested, and the last time it was there. */
  rest: TimedPoint
  /** How far the finger went, in its own pixels, that the sight has still to make up. */
  behind: Point
}

const LEVEL: Point = { x: 0, y: 0 }

const lengthBetween = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y)

/** On the board, in millimetres. The same one for as long as the sight hasn’t moved. */
export const aimOf = (hold: Hold): Point => hold.trail.at(-1)!

export function takeHold({ x, y }: Point, finger: TimedPoint): Hold {
  return { path: [finger], trail: [{ x, y, t: finger.t }], isSliding: false, rest: finger, behind: LEVEL }
}

function keepOnTheBoard(point: Point): Point {
  const out = distance(point)
  const share = out > SIGHT.furthest ? SIGHT.furthest / out : 1
  return { x: point.x * share, y: point.y * share }
}

function speedOf(path: readonly TimedPoint[]): number {
  const to = path.at(-1)!
  const from = path.findLast(point => to.t - point.t >= SIGHT.speedOverMs) ?? path[0]!
  return lengthBetween(from, to) / Math.max(1, to.t - from.t)
}

/** Stops the sight following the finger, which is here. */
const lockAt = (hold: Hold, rest: TimedPoint): Hold => ({ ...hold, isSliding: false, rest, behind: LEVEL })

/** Puts the sight back to where it was before a flick dragged it. */
function takeBack(hold: Hold, at: number): Hold {
  const before = hold.trail.findLastIndex(spot => at - spot.t >= SIGHT.lookBackMs)
  return { ...hold, trail: hold.trail.slice(0, Math.max(0, before) + 1) }
}

function slide(hold: Hold, from: TimedPoint, to: TimedPoint): Hold {
  const aim = aimOf(hold)
  const { behind } = hold
  const share = Math.min(1, (to.t - from.t) / SIGHT.catchUpMs)
  const moved = keepOnTheBoard({
    x: aim.x + (to.x - from.x + behind.x * share) / SIGHT.pixelsPerMm * SIGHT.gain,
    y: aim.y + (to.y - from.y + behind.y * share) / SIGHT.pixelsPerMm * SIGHT.gain,
  })
  return {
    ...hold,
    trail: [...hold.trail, { ...moved, t: to.t }].slice(-SIGHT.keep),
    rest: lengthBetween(hold.rest, to) <= SIGHT.restWithin ? hold.rest : to,
    behind: { x: behind.x * (1 - share), y: behind.y * (1 - share) },
  }
}

/** Locked: nothing moves, but the finger may be on its way to a slide. */
function waitToSlide(hold: Hold, finger: TimedPoint): Hold {
  const { rest } = hold
  const gone = lengthBetween(rest, finger)
  if (gone <= SIGHT.restWithin)
    return { ...hold, rest: { ...rest, t: finger.t } }
  const isGoingUp = rest.y - finger.y >= gone * THROW.leastUp
  const couldBeAFlick = isGoingUp && (finger.t - rest.t < SIGHT.slideAfterMs || speedOf(hold.path) > SIGHT.slideUpSpeed)
  if (gone < SIGHT.slideFrom || couldBeAFlick)
    return hold
  // All but the first few pixels, which are what it takes to unlock.
  const share = (gone - SIGHT.slideFrom) / gone
  return { ...hold, isSliding: true, rest: finger, behind: { x: (finger.x - rest.x) * share, y: (finger.y - rest.y) * share } }
}

/** Moves the sight with a finger that is sliding, and with no other. */
export function moveHold(before: Hold, finger: TimedPoint): Hold {
  const last = before.path.at(-1)!
  const hold = { ...before, path: [...before.path, finger].slice(-SIGHT.keep) }
  if (hold.isSliding && finger.t - hold.rest.t >= SIGHT.restMs)
    return waitToSlide(lockAt(hold, last), finger)
  if (speedOf(hold.path) > SIGHT.slideSpeed)
    return lockAt(hold.isSliding ? takeBack(hold, finger.t) : hold, finger)
  return hold.isSliding ? slide(hold, last, finger) : waitToSlide(hold, finger)
}

/**
 * The finger has lifted. Null when it was not a throw: a tap, a wobble, or a finger that had already stopped. The aim is
 * where the sight is, unless a throw too soft to be told from a slide has been dragging it.
 */
export function letGo(hold: Hold, at: number): { aim: Point, flick: Flick } | null {
  const hadStopped = at - hold.path.at(-1)!.t >= THROW.readMs
  const flick = hadStopped ? null : readFlick(hold.path)
  if (!flick)
    return null
  const { x, y } = aimOf(hold.isSliding ? takeBack(hold, at) : hold)
  return { aim: { x, y }, flick }
}

/** Arrow keys. */
export function nudge(aim: Point, across: number, down: number): Point {
  const keep = (value: number) => Math.min(SIGHT.keyFurthest, Math.max(-SIGHT.keyFurthest, value))
  return { x: keep(aim.x + across * SIGHT.keyStep), y: keep(aim.y + down * SIGHT.keyStep) }
}
