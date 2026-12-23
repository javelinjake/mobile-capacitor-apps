import type { Box, Floor, TrackDimensions } from './house'
import type { Route, RoutePoint } from './route'
import { loopDelta, offsetPoint, pointAt } from './route'

/** One way a route breaks the rules, where it happens, and by how much. */
export interface TrackProblem {
  rule: 'closed' | 'radius' | 'grade' | 'crossing' | 'floor' | 'obstacle' | 'rail'
  at: number
  detail: string
}

interface Sample extends RoutePoint {
  s: number
}

function sample(route: Route, step: number): Sample[] {
  const count = Math.ceil(route.length / step)
  return Array.from({ length: count }, (_, index) => ({ s: index * route.length / count, ...pointAt(route, index * route.length / count) }))
}

const inside = (floor: Floor, x: number, z: number) => x >= floor.x0 && x <= floor.x1 && z >= floor.z0 && z <= floor.z1
function overlaps(box: Box, x: number, z: number, y0: number, y1: number) {
  return x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1 && y0 < box.y1 && y1 > box.y0
}

/**
 * Checks a route against its room and the track's own limits, every `step` metres along it:
 *
 * - it closes: the end meets the start in position and heading;
 * - no bend is tighter than `minRadius`, and no slope steeper than `maxGrade`;
 * - wherever two stretches pass over the same floor, one runs high enough above the other for a car to pass under its
 *   deck (`car.height + headroom + deck`), and elsewhere their rails stay `gap` apart;
 * - the road and its rails stay on the floors the route may use, and touch no furniture, wall or leg, counting the
 *   height of a car for anything above (the bed frame);
 * - a car in either lane, with its corners swinging out on bends, stays off the rails.
 */
export function inspectRoute(route: Route, house: { obstacles: readonly Box[] }, floors: readonly Floor[], track: TrackDimensions, step = 0.01): TrackProblem[] {
  const problems: TrackProblem[] = []
  const points = sample(route, step)
  const report = (rule: TrackProblem['rule'], at: number, detail: string) => {
    if (!problems.some(problem => problem.rule === rule && Math.abs(loopDelta(problem.at, at, route.length)) < 0.5))
      problems.push({ rule, at, detail })
  }

  const end = pointAt(route, route.length - 1e-9)
  const start = pointAt(route, 0)
  const turn = Math.abs(Math.atan2(Math.sin(end.heading - start.heading), Math.cos(end.heading - start.heading)))
  if (Math.hypot(end.x - start.x, end.z - start.z) > 1e-6 || turn > 1e-6)
    report('closed', 0, `ends ${Math.hypot(end.x - start.x, end.z - start.z).toFixed(6)} m from the start`)

  const outer = track.halfWidth + track.rail.width
  const clearance = track.car.height + track.headroom + track.deck
  for (const point of points) {
    if (Math.abs(point.curvature) > 1 / track.minRadius + 1e-9)
      report('radius', point.s, `radius ${(1 / Math.abs(point.curvature)).toFixed(3)} m`)
    if (Math.abs(point.grade) > track.maxGrade + 1e-9)
      report('grade', point.s, `grade ${point.grade.toFixed(3)}`)
    for (const across of [-outer, -track.halfWidth / 2, 0, track.halfWidth / 2, outer]) {
      const edge = offsetPoint(point, across)
      if (!floors.some(floor => inside(floor, edge.x, edge.z)))
        report('floor', point.s, `off the floor at (${edge.x.toFixed(2)}, ${edge.z.toFixed(2)})`)
      const hit = house.obstacles.find(box => overlaps(box, edge.x, edge.z, point.y - track.deck, point.y + track.car.height + track.headroom))
      if (hit)
        report('obstacle', point.s, `touches ${hit.id} at (${edge.x.toFixed(2)}, ${edge.z.toFixed(2)})`)
    }
  }

  // Each sample's cross-section is the line from rail to rail. Two stretches clash where their cross-sections come
  // within `gap` of each other on the plan without one passing high enough over the other. Samples nearer along the
  // route than half a turn at the tightest radius are the same stretch, not two.
  const window = Math.PI * track.minRadius
  const cell = 2 * outer + track.gap
  const sections = points.map(point => ({ point, a: offsetPoint(point, -outer), b: offsetPoint(point, outer) }))
  const grid = new Map<string, typeof sections>()
  const key = (x: number, z: number) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`
  for (const section of sections) {
    const k = key(section.point.x, section.point.z)
    grid.set(k, [...(grid.get(k) ?? []), section])
  }
  for (const section of sections) {
    const { point } = section
    const cx = Math.floor(point.x / cell)
    const cz = Math.floor(point.z / cell)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (const other of grid.get(`${cx + dx},${cz + dz}`) ?? []) {
          if (other.point.s <= point.s || Math.abs(loopDelta(point.s, other.point.s, route.length)) < window)
            continue
          const between = Math.abs(other.point.y - point.y)
          if (between < clearance && segmentDistance(section.a, section.b, other.a, other.b) < track.gap)
            report('crossing', point.s, `meets the stretch at ${other.point.s.toFixed(2)} m, (${point.x.toFixed(2)}, ${point.z.toFixed(2)}), with ${between.toFixed(3)} m between`)
        }
      }
    }
  }

  // A car is a rectangle whose ends sit on its lane; its corners must stay inside the road edge.
  const half = track.car.length / 2
  for (const lane of [-track.laneOffset, track.laneOffset]) {
    for (const point of points) {
      const rear = offsetPoint(pointAt(route, point.s - half), lane)
      const front = offsetPoint(pointAt(route, point.s + half), lane)
      const heading = Math.atan2(front.z - rear.z, front.x - rear.x)
      const mid = { x: (front.x + rear.x) / 2, z: (front.z + rear.z) / 2 }
      for (const along of [-half, half]) {
        for (const side of [-track.car.width / 2, track.car.width / 2]) {
          const corner = {
            x: mid.x + along * Math.cos(heading) - side * Math.sin(heading),
            z: mid.z + along * Math.sin(heading) + side * Math.cos(heading),
          }
          if (distanceToCentreline(route, corner, point.s, track.car.length) > track.halfWidth)
            report('rail', point.s, `a car in lane ${lane > 0 ? 'L' : 'R'} reaches the rail`)
        }
      }
    }
  }
  return problems
}

/** Distance on the plan from a point to the nearest centreline point within `span` metres of route distance `near`. */
function distanceToCentreline(route: Route, at: { x: number, z: number }, near: number, span: number): number {
  let best = Number.POSITIVE_INFINITY
  for (let s = near - span; s <= near + span; s += 0.005) {
    const point = pointAt(route, s)
    best = Math.min(best, Math.hypot(point.x - at.x, point.z - at.z))
  }
  return best
}

interface Plan { x: number, z: number }

/** Shortest distance on the plan between segments `ab` and `cd`. */
function segmentDistance(a: Plan, b: Plan, c: Plan, d: Plan): number {
  const cross = (o: Plan, p: Plan, q: Plan) => (p.x - o.x) * (q.z - o.z) - (p.z - o.z) * (q.x - o.x)
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0)))
    return 0
  return Math.min(pointToSegment(a, c, d), pointToSegment(b, c, d), pointToSegment(c, a, b), pointToSegment(d, a, b))
}

function pointToSegment(p: Plan, a: Plan, b: Plan): number {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz)
}
