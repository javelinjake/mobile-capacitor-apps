/**
 * Track geometry on the floor plan, in metres. `x` runs along the back wall, `z` from the back wall towards the camera,
 * and `y` is up. Angles are radians in the x–z plane: 0 points along +x, π/2 along +z.
 *
 * Turns are named by the maths, not by the driver: an `L` turn increases the angle (from +x towards +z), which on a
 * plan drawn with +z down the page is clockwise, the driver's right. An `R` turn decreases it.
 *
 * A route is a list of poses joined by Dubins paths (arc, straight, arc): the shortest joins with a given turning
 * radius. That makes every bend radius exact, the loop close exactly, and arc length exact, as with real toy track.
 */
export interface Pose {
  x: number
  z: number
  heading: number
}

export type Turn = 'L' | 'R'
export type DubinsWord = 'LSL' | 'RSR' | 'LSR' | 'RSL'
const WORDS: readonly DubinsWord[] = ['LSL', 'RSR', 'LSR', 'RSL']

export type Segment
  = | { kind: 'line', length: number, x: number, z: number, heading: number }
    | { kind: 'arc', length: number, cx: number, cz: number, radius: number, start: number, turn: Turn }

const TAU = Math.PI * 2
/** An angle as a turn from 0 up to a full circle, where a hair under a full circle (rounding) counts as no turn. */
function wrap(angle: number): number {
  const turn = ((angle % TAU) + TAU) % TAU
  return turn > TAU - 1e-9 ? 0 : turn
}

/** Centre of the circle a pose turns round, left or right, at `radius`. */
function centre(pose: Pose, turn: Turn, radius: number) {
  const side = turn === 'L' ? 1 : -1
  return { x: pose.x - side * radius * Math.sin(pose.heading), z: pose.z + side * radius * Math.cos(pose.heading) }
}

interface Join { word: DubinsWord, first: number, straight: number, second: number, heading: number }

function solve(from: Pose, to: Pose, radius: number, word: DubinsWord): Join | null {
  const a = centre(from, word[0] as Turn, radius)
  const b = centre(to, word[2] as Turn, radius)
  const dx = b.x - a.x
  const dz = b.z - a.z
  const span = Math.hypot(dx, dz)
  const angle = Math.atan2(dz, dx)
  let heading: number
  let straight: number
  if (word === 'LSL' || word === 'RSR') {
    heading = angle
    straight = span
  }
  else {
    if (span < 2 * radius)
      return null
    straight = Math.sqrt(span * span - 4 * radius * radius)
    const tilt = Math.atan2(2 * radius, straight)
    heading = word === 'LSR' ? angle + tilt : angle - tilt
  }
  const first = word[0] === 'L' ? wrap(heading - from.heading) : wrap(from.heading - heading)
  const second = word[2] === 'L' ? wrap(to.heading - heading) : wrap(heading - to.heading)
  return { word, first, straight, second, heading }
}

function joinLength(join: Join, radius: number): number {
  return (join.first + join.second) * radius + join.straight
}

/** The shortest arc–straight–arc join from one pose to the next, or the named one. */
export function dubins(from: Pose, to: Pose, radius: number, word?: DubinsWord): Join {
  let best: Join | null = null
  for (const candidate of word ? [word] : WORDS) {
    const join = solve(from, to, radius, candidate)
    if (join && (!best || joinLength(join, radius) < joinLength(best, radius)))
      best = join
  }
  if (!best)
    throw new Error(`No ${word ?? 'Dubins'} join from (${from.x}, ${from.z}) to (${to.x}, ${to.z})`)
  return best
}

/** Turns a join into its (up to three) segments, skipping any of zero length. */
export function joinSegments(from: Pose, join: Join, radius: number): Segment[] {
  const segments: Segment[] = []
  const firstTurn = join.word[0] as Turn
  const secondTurn = join.word[2] as Turn
  const a = centre(from, firstTurn, radius)
  if (join.first > 1e-9)
    segments.push(arcFrom(a, radius, from.heading, firstTurn, join.first))
  const tangent = poseOnArc(a, radius, from.heading, firstTurn, join.first)
  if (join.straight > 1e-9)
    segments.push({ kind: 'line', length: join.straight, x: tangent.x, z: tangent.z, heading: join.heading })
  const entry = { x: tangent.x + join.straight * Math.cos(join.heading), z: tangent.z + join.straight * Math.sin(join.heading), heading: join.heading }
  if (join.second > 1e-9)
    segments.push(arcFrom(centre(entry, secondTurn, radius), radius, join.heading, secondTurn, join.second))
  return segments
}

/** An arc starting at heading `heading` on the circle round `c`; `start` is the angle of the start point from the centre. */
function arcFrom(c: { x: number, z: number }, radius: number, heading: number, turn: Turn, sweep: number): Segment {
  const start = turn === 'L' ? heading - Math.PI / 2 : heading + Math.PI / 2
  return { kind: 'arc', length: sweep * radius, cx: c.x, cz: c.z, radius, start, turn }
}

function poseOnArc(c: { x: number, z: number }, radius: number, heading: number, turn: Turn, sweep: number): Pose {
  const side = turn === 'L' ? 1 : -1
  const start = heading - side * Math.PI / 2
  const angle = start + side * sweep
  return { x: c.x + radius * Math.cos(angle), z: c.z + radius * Math.sin(angle), heading: heading + side * sweep }
}

/** Where a segment is, `along` metres in, with its heading and signed curvature (positive turning left). */
export function poseOnSegment(segment: Segment, along: number): Pose & { curvature: number } {
  if (segment.kind === 'line')
    return { x: segment.x + along * Math.cos(segment.heading), z: segment.z + along * Math.sin(segment.heading), heading: segment.heading, curvature: 0 }
  const side = segment.turn === 'L' ? 1 : -1
  const angle = segment.start + side * along / segment.radius
  return {
    x: segment.cx + segment.radius * Math.cos(angle),
    z: segment.cz + segment.radius * Math.sin(angle),
    heading: angle + side * Math.PI / 2,
    curvature: side / segment.radius,
  }
}
