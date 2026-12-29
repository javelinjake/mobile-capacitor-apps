import type { Gate } from './challenge'
import type { Line } from './environment'

/** A race track on the floor: a loop through these points, [x, z], driven in order. */
export interface Course {
  points: ReadonlyArray<readonly [number, number]>
  width: number
}

export interface CoursePoint {
  x: number
  z: number
  /** Which way the track runs here: a unit vector. */
  dx: number
  dz: number
  /** Metres from the start. */
  at: number
}

function spline(p0: number, p1: number, p2: number, p3: number, t: number) {
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
}

/** The middle of the track as a smooth loop, one point about every `spacing` metres, the first at the start line. */
export function traceCourse(course: Course, spacing = 1): CoursePoint[] {
  const { points } = course
  const rough: Array<[number, number]> = []
  points.forEach((point, index) => {
    const at = (offset: number) => points[(index + offset + points.length) % points.length]!
    const steps = Math.max(4, Math.ceil(Math.hypot(at(1)[0] - point[0], at(1)[1] - point[1]) * 4))
    for (let step = 0; step < steps; step++) {
      const t = step / steps
      rough.push([spline(at(-1)[0], point[0], at(1)[0], at(2)[0], t), spline(at(-1)[1], point[1], at(1)[1], at(2)[1], t)])
    }
  })
  const lengths = [0]
  rough.forEach((point, index) => {
    const next = rough[(index + 1) % rough.length]!
    lengths.push(lengths[index]! + Math.hypot(next[0] - point[0], next[1] - point[1]))
  })
  const total = lengths[rough.length]!
  const count = Math.max(8, Math.round(total / spacing))
  const even: Array<[number, number]> = []
  let segment = 0
  for (let i = 0; i < count; i++) {
    const wanted = (i / count) * total
    while (lengths[segment + 1]! <= wanted)
      segment++
    const t = (wanted - lengths[segment]!) / (lengths[segment + 1]! - lengths[segment]!)
    const [from, to] = [rough[segment]!, rough[(segment + 1) % rough.length]!]
    even.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t])
  }
  return even.map(([x, z], index) => {
    const [before, after] = [even[(index - 1 + count) % count]!, even[(index + 1) % count]!]
    const length = Math.hypot(after[0] - before[0], after[1] - before[1])
    return { x, z, dx: (after[0] - before[0]) / length, dz: (after[1] - before[1]) / length, at: (index / count) * total }
  })
}

export const courseLength = (trace: readonly CoursePoint[]) => trace.length < 2 ? 0 : trace[trace.length - 1]!.at + trace[1]!.at

/** A line across the track, a share (0 to 1) of the way round. */
export function courseGate(course: Course, trace: readonly CoursePoint[], share: number, id: string): Gate {
  const point = trace[Math.round(share * trace.length) % trace.length]!
  return { id, centre: [point.x, 0, point.z], direction: [point.dx, point.dz], halfWidth: course.width * 0.9, halfHeight: 2 }
}

/** The gates of a whole race: every lap's gates in order, then the finish on the start line. */
export function raceGates(course: Course, laps: number, perLap = 6): { checkpoints: Gate[], finish: Gate } {
  const trace = traceCourse(course)
  const line = (id: string) => courseGate(course, trace, 0, id)
  const checkpoints: Gate[] = []
  for (let lap = 1; lap <= laps; lap++) {
    for (let index = 1; index < perLap; index++)
      checkpoints.push(courseGate(course, trace, index / perLap, `lap-${lap}-${index}`))
    if (lap < laps)
      checkpoints.push(line(`lap-${lap + 1}`))
  }
  return { checkpoints, finish: line('finish') }
}

/** A place on the starting grid: `row` cars back from the line and `side` metres left of the middle. */
export function gridSpot(course: Course, back: number, side: number): { ground: readonly [number, number, number], yaw: number, pitch: number } {
  // Finely, so that two cars side by side are.
  const trace = traceCourse(course, 0.1)
  const total = courseLength(trace)
  const wanted = total - back
  const point = trace.reduce((best, candidate) => Math.abs(candidate.at - wanted) < Math.abs(best.at - wanted) ? candidate : best)
  // Left of a car heading (dx, dz) is (dz, -dx).
  return { ground: [point.x + point.dz * side, 0, point.z - point.dx * side], yaw: Math.atan2(point.dx, point.dz), pitch: 0 }
}

/** Metres between one arrow on the track and the next. */
const ARROW_EVERY = 4

/** The tape down both sides of the track, and the line across the start. */
export function courseLines(id: string, course: Course, colour: string): Line[] {
  const trace = traceCourse(course)
  const side = (offset: number) => trace.map(point => [point.x + point.dz * offset, point.z - point.dx * offset] as const)
  const half = course.width / 2
  const start = trace[0]!
  // An arrow every few metres, so it is plain which way round to go.
  const arrows = trace.filter((_, index) => index % ARROW_EVERY === 3).map<Line>((point, index) => {
    const at = (along: number, left: number) => [point.x + point.dx * along + point.dz * left, point.z + point.dz * along - point.dx * left] as const
    return { id: `${id}-arrow-${index}`, points: [at(-0.3, 0.5), at(0.3, 0), at(-0.3, -0.5)], width: 0.16, colour }
  })
  return [
    { id: `${id}-left`, points: side(half), width: 0.12, colour, closed: true },
    { id: `${id}-right`, points: side(-half), width: 0.12, colour, closed: true },
    { id: `${id}-start`, points: [[start.x + start.dz * half, start.z - start.dx * half], [start.x - start.dz * half, start.z + start.dx * half]], width: 0.5, colour: '#ffffff', chequered: true },
    ...arrows,
  ]
}
