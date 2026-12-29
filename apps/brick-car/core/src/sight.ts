import type { EnvironmentDefinition, StaticBox } from './environment'
import type { Vec3 } from './units'

/** How much of the straight line between two points is clear of a box, 0 to 1. 1 when it misses, or starts inside it. */
function clearOf({ centre, half, rotation = [0, 0, 0, 1] }: StaticBox, from: Vec3, to: Vec3): number {
  const [x, y, z, w] = [-rotation[0], -rotation[1], -rotation[2], rotation[3]]
  const turn = (v: Vec3): Vec3 => {
    const t: Vec3 = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]
    return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]
  }
  const start = turn([from[0] - centre[0], from[1] - centre[1], from[2] - centre[2]])
  const move = turn([to[0] - from[0], to[1] - from[1], to[2] - from[2]])
  let [enter, leave] = [0, 1]
  for (const axis of [0, 1, 2] as const) {
    if (Math.abs(move[axis]) < 1e-9) {
      if (Math.abs(start[axis]) > half[axis])
        return 1
      continue
    }
    const a = (-half[axis] - start[axis]) / move[axis]
    const b = (half[axis] - start[axis]) / move[axis]
    enter = Math.max(enter, Math.min(a, b))
    leave = Math.min(leave, Math.max(a, b))
  }
  return enter > 0 && enter < leave ? enter : 1
}

/** How much of the way from one point to another nothing fixed in the place is in, 0 to 1. For choosing where a camera can stand. */
export function sightLine(environment: Pick<EnvironmentDefinition, 'boxes'>, from: Vec3, to: Vec3): number {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const clear = environment.boxes.reduce((least, box) => Math.min(least, clearOf(box, from, to)), 1)
  // Stop a little short of whatever it is, so the camera is not half in it.
  return clear < 1 && length > 0 ? Math.max(0, clear - 0.15 / length) : 1
}
