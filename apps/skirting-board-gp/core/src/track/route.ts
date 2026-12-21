import type { DubinsWord, Pose, Segment } from './geometry'
import { dubins, joinSegments, poseOnSegment } from './geometry'

/** A point the route passes through, and how it joins the next one. */
export interface Waypoint extends Pose {
  /** Turning radius of the join to the next waypoint. */
  radius: number
  /** Force a join shape when the shortest one is not the intended line. */
  word?: DubinsWord
  /** Name for this point, so a bridge or the start line can refer to it. */
  name?: string
}

/** A raised stretch: full `height` for `plateau` metres either side of a waypoint, easing down over `ramp` metres. */
export interface Rise {
  at: string
  height: number
  plateau: number
  ramp: number
}

export interface RouteDefinition {
  id: string
  waypoints: Waypoint[]
  rises: Rise[]
  /** The start and finish line: a named waypoint. */
  start: string
}

export interface Route {
  id: string
  /** Centreline length, metres. */
  length: number
  segments: Segment[]
  /** Distance at which each segment starts. */
  offsets: number[]
  /** Distances of the named waypoints. */
  marks: Record<string, number>
  rises: { centre: number, height: number, plateau: number, ramp: number }[]
}

export interface RoutePoint {
  x: number
  /** Road surface height. */
  y: number
  z: number
  heading: number
  /** Signed curvature, 1 / radius, positive turning left. */
  curvature: number
  /** Rise over run along the centreline. */
  grade: number
}

/**
 * Builds a closed route through the waypoints, starting at the start line. Distances are measured from the start line
 * in the direction of travel.
 */
export function buildRoute(definition: RouteDefinition): Route {
  const { waypoints } = definition
  const first = waypoints.findIndex(point => point.name === definition.start)
  if (first < 0)
    throw new Error(`No waypoint named ${definition.start}`)
  const ordered = [...waypoints.slice(first), ...waypoints.slice(0, first)]
  const segments: Segment[] = []
  const offsets: number[] = []
  const marks: Record<string, number> = {}
  let distance = 0
  ordered.forEach((point, index) => {
    if (point.name)
      marks[point.name] = distance
    const next = ordered[(index + 1) % ordered.length]!
    for (const segment of joinSegments(point, dubins(point, next, point.radius, point.word), point.radius)) {
      offsets.push(distance)
      segments.push(segment)
      distance += segment.length
    }
  })
  const rises = definition.rises.map((rise) => {
    const centre = marks[rise.at]
    if (centre === undefined)
      throw new Error(`No waypoint named ${rise.at}`)
    return { centre, height: rise.height, plateau: rise.plateau, ramp: rise.ramp }
  })
  return { id: definition.id, length: distance, segments, offsets, marks, rises }
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const smoothSlope = (t: number) => 6 * t * (1 - t)

/** Shortest signed distance from `a` to `b` round a loop of `length`. */
export function loopDelta(a: number, b: number, length: number): number {
  const d = ((b - a) % length + length) % length
  return d > length / 2 ? d - length : d
}

function elevation(route: Route, distance: number): { y: number, grade: number } {
  let y = 0
  let grade = 0
  for (const rise of route.rises) {
    const away = loopDelta(rise.centre, distance, route.length)
    const out = Math.abs(away) - rise.plateau
    if (out <= 0) {
      y += rise.height
    }
    else if (out < rise.ramp) {
      const t = 1 - out / rise.ramp
      y += rise.height * smooth(t)
      grade += -Math.sign(away) * rise.height * smoothSlope(t) / rise.ramp
    }
  }
  return { y, grade }
}

/** The centreline at `distance` from the start line (any distance: it wraps round the lap). */
export function pointAt(route: Route, distance: number): RoutePoint {
  const d = ((distance % route.length) + route.length) % route.length
  let low = 0
  let high = route.segments.length - 1
  while (low < high) {
    const mid = (low + high + 1) >> 1
    if (route.offsets[mid]! <= d)
      low = mid
    else
      high = mid - 1
  }
  const segment = route.segments[low]!
  const pose = poseOnSegment(segment, Math.min(segment.length, d - route.offsets[low]!))
  const { y, grade } = elevation(route, d)
  return { x: pose.x, y, z: pose.z, heading: pose.heading, curvature: pose.curvature, grade }
}

/** A point beside the centreline, `offset` metres to the side `L` turns bend towards (the driver's right). */
export function offsetPoint(point: RoutePoint, offset: number): { x: number, y: number, z: number } {
  return { x: point.x - offset * Math.sin(point.heading), y: point.y, z: point.z + offset * Math.cos(point.heading) }
}
