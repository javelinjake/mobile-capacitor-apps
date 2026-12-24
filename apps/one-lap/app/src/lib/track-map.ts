import type { Point } from '@ld/one-lap-core'

export interface MapLines {
  /** The road, as an SVG path that also draws on a canvas. */
  road: string
  /** Across the road where the lap starts. */
  start: string
  /** Turns a place on the track into a place on the map. */
  place: (x: number, y: number) => [x: number, y: number]
  /** Which way is out of the road at a point, one long. */
  out: (index: number) => [x: number, y: number]
}

const round = (n: number) => Math.round(n * 10) / 10

/** Draws a track to fit a box, the same shape the car drives on. `road` is how wide the road is, `gap` the room left around it. */
export function mapLines(points: readonly Point[], width: number, height: number, road: number, gap = road * 0.7): MapLines {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of points) {
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const scale = Math.min((width - gap * 2) / (right - left), (height - gap * 2) / (bottom - top))
  const place = (x: number, y: number): [number, number] => [
    round(width / 2 + (x - (left + right) / 2) * scale),
    round(height / 2 + (y - (top + bottom) / 2) * scale),
  ]
  const out = (index: number): [number, number] => {
    const n = points.length
    const [ax, ay] = points[(index + n - 1) % n]!
    const [bx, by] = points[(index + 1) % n]!
    const length = Math.hypot(bx - ax, by - ay) || 1
    return [-(by - ay) / length, (bx - ax) / length]
  }
  const [sx, sy] = place(...points[0]!)
  const [ox, oy] = out(0)
  const half = road / 2
  return {
    road: `${points.map((point, i) => `${i === 0 ? 'M' : 'L'}${place(...point).join(' ')}`).join('')}Z`,
    start: `M${round(sx - ox * half)} ${round(sy - oy * half)}L${round(sx + ox * half)} ${round(sy + oy * half)}`,
    place,
    out,
  }
}
