import type { Waypoint } from './route'

/** A corner of a circuit drawn as a polygon: where its two straights would meet, and the radius that rounds it off. */
export interface Corner {
  x: number
  z: number
  radius: number
  /** Names a point on the straight that leaves this corner, `at` of the way (0 to 1) to the next bend. */
  mark?: { name: string, at: number }
}

const turnOf = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/**
 * Turns a closed polygon with rounded corners into waypoints: one where each bend ends, and one for each named point on
 * a straight. Every join between them is then a straight and one bend, so a circuit can be written down as its corners.
 * Throws when two bends need more room than the straight between them has.
 */
export function loop(corners: readonly Corner[]): Waypoint[] {
  const count = corners.length
  const at = (index: number) => corners[(index + count) % count]!
  const headings = corners.map((corner, index) => Math.atan2(at(index + 1).z - corner.z, at(index + 1).x - corner.x))
  /** How far along each straight its bend reaches, measured from the corner. */
  const reach = corners.map((corner, index) => corner.radius * Math.tan(Math.abs(turnOf(headings[(index + count - 1) % count]!, headings[index]!)) / 2))
  return corners.flatMap((corner, index) => {
    const next = at(index + 1)
    const heading = headings[index]!
    const span = Math.hypot(next.x - corner.x, next.z - corner.z)
    const straight = span - reach[index]! - reach[(index + 1) % count]!
    if (straight < -1e-9)
      throw new Error(`The bends at (${corner.x}, ${corner.z}) and (${next.x}, ${next.z}) overlap by ${(-straight).toFixed(3)} m`)
    const word = turnOf(heading, headings[(index + 1) % count]!) >= 0 ? 'LSL' : 'RSR'
    const along = (distance: number): Waypoint => ({
      x: corner.x + distance * Math.cos(heading),
      z: corner.z + distance * Math.sin(heading),
      heading,
      radius: next.radius,
      word,
    })
    const exit = along(reach[index]!)
    return corner.mark
      ? [exit, { ...along(reach[index]! + Math.max(0, straight) * corner.mark.at), name: corner.mark.name }]
      : [exit]
  })
}
