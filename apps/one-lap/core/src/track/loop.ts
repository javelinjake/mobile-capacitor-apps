import type { Point } from '../types'

/** How far apart the points of a finished track are. */
export const GAP = 6
const PIECES = 40

/** Everything about a smooth closed curve that the maker needs. */
export interface Curve {
  points: Point[]
  length: number
}

function between(a: number, b: number, c: number, d: number, t: number) {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * (t * t) + (3 * b - a - 3 * c + d) * (t * t * t))
}

/** A smooth loop through a few corners (Catmull-Rom), then a point every `GAP` units along it. */
export function smoothLoop(corners: readonly Point[]): Curve {
  const raw: Point[] = []
  const n = corners.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [corners[(i + n - 1) % n]!, corners[i]!, corners[(i + 1) % n]!, corners[(i + 2) % n]!]
    for (let k = 0; k < PIECES; k++) {
      const t = k / PIECES
      raw.push([between(a[0], b[0], c[0], d[0], t), between(a[1], b[1], c[1], d[1], t)])
    }
  }

  let length = 0
  const at = [0]
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i]!
    const q = raw[(i + 1) % raw.length]!
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    length += Math.sqrt(dx * dx + dy * dy)
    at.push(length)
  }

  const count = Math.round(length / GAP)
  const points: Point[] = []
  let j = 0
  for (let i = 0; i < count; i++) {
    const along = i / count * length
    while (at[j + 1]! < along)
      j++
    const u = (along - at[j]!) / (at[j + 1]! - at[j]! || 1)
    const p = raw[j]!
    const q = raw[(j + 1) % raw.length]!
    points.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u])
  }
  return { points, length }
}

/** How sharply the track bends at a point: one over the radius, with a sign for which way (right is more than none). */
export function bendAt(points: readonly Point[], i: number, k = 4): number {
  const n = points.length
  const a = points[(i + n - k) % n]!
  const b = points[i]!
  const c = points[(i + k) % n]!
  const x1 = b[0] - a[0]
  const y1 = b[1] - a[1]
  const x2 = c[0] - b[0]
  const y2 = c[1] - b[1]
  const l1 = Math.sqrt(x1 * x1 + y1 * y1)
  const l2 = Math.sqrt(x2 * x2 + y2 * y2)
  const x3 = c[0] - a[0]
  const y3 = c[1] - a[1]
  const l3 = Math.sqrt(x3 * x3 + y3 * y3)
  return 2 * (x1 * y2 - y1 * x2) / (l1 * l2 * l3 || 1)
}
