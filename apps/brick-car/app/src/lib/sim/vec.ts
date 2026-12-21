export type V3 = [number, number, number]
/** Quaternion as x, y, z, w. */
export type Quat = [number, number, number, number]

export const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!
export const add = (a: readonly number[], b: readonly number[]): V3 => [a[0]! + b[0]!, a[1]! + b[1]!, a[2]! + b[2]!]
export const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!]
export const scale = (a: readonly number[], s: number): V3 => [a[0]! * s, a[1]! * s, a[2]! * s]
export function cross(a: readonly number[], b: readonly number[]): V3 {
  return [
    a[1]! * b[2]! - a[2]! * b[1]!,
    a[2]! * b[0]! - a[0]! * b[2]!,
    a[0]! * b[1]! - a[1]! * b[0]!,
  ]
}
export const length = (a: readonly number[]) => Math.hypot(a[0]!, a[1]!, a[2]!)
export function normalize(a: readonly number[]): V3 {
  const l = length(a)
  return l > 1e-9 ? scale(a, 1 / l) : [0, 0, 0]
}

export function rotate(q: Quat, v: readonly number[]): V3 {
  const [x, y, z, w] = q
  const [vx, vy, vz] = [v[0]!, v[1]!, v[2]!]
  // t = 2 * cross(q.xyz, v); result = v + w * t + cross(q.xyz, t)
  const tx = 2 * (y * vz - z * vy)
  const ty = 2 * (z * vx - x * vz)
  const tz = 2 * (x * vy - y * vx)
  return [
    vx + w * tx + (y * tz - z * ty),
    vy + w * ty + (z * tx - x * tz),
    vz + w * tz + (x * ty - y * tx),
  ]
}

export const rotateInverse = (q: Quat, v: readonly number[]): V3 => rotate([-q[0], -q[1], -q[2], q[3]], v)

/** Rotation about the vertical axis. */
export const quatFromYaw = (yaw: number): Quat => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]

export function multiply(a: Quat, b: Quat): Quat {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ]
}

/** Turn about the vertical axis, then tip the nose down by `pitch` (to sit on a slope). */
export const quatFromYawPitch = (yaw: number, pitch: number): Quat => multiply(quatFromYaw(yaw), [Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)])
