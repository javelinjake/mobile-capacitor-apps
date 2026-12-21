import type { Stroke } from './types'

export type Point = [number, number]

/** What a game's drawings may hold. Each drawing game has its own (`config.doodle`, `config.claim.drawing`). */
export interface DrawingLimits {
  grid: { width: number, height: number }
  pens: number
  widths: number
  maxStrokes: number
  maxPoints: number
  maxBytes: number
  /** Ramer-Douglas-Peucker tolerance, in grid units. */
  simplifyTolerance: number
}

/** A stroke's stored points (first absolute, then deltas) as absolute grid points. */
export function decodePoints(points: readonly number[]): Point[] {
  const out: Point[] = []
  let x = 0
  let y = 0
  for (let index = 0; index + 1 < points.length; index += 2) {
    x = index === 0 ? points[0] : x + points[index]
    y = index === 0 ? points[1] : y + points[index + 1]
    out.push([x, y])
  }
  return out
}

/** Absolute grid points as stored: whole numbers, the first absolute and each later one a difference. */
export function encodePoints(points: readonly Point[]): number[] {
  const out: number[] = []
  let lastX = 0
  let lastY = 0
  points.forEach(([rawX, rawY], index) => {
    const x = Math.round(rawX)
    const y = Math.round(rawY)
    out.push(index === 0 ? x : x - lastX, index === 0 ? y : y - lastY)
    lastX = x
    lastY = y
  })
  return out
}

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0)
    return Math.hypot(point[0] - from[0], point[1] - from[1])
  const along = Math.max(0, Math.min(1, ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / lengthSquared))
  return Math.hypot(point[0] - (from[0] + along * dx), point[1] - (from[1] + along * dy))
}

/** Ramer-Douglas-Peucker: the fewest points that stay within `tolerance` of the line as drawn. */
export function simplify(points: readonly Point[], tolerance: number): Point[] {
  if (points.length <= 2)
    return [...points]
  const keep = Array.from({ length: points.length }).fill(false)
  keep[0] = true
  keep[points.length - 1] = true
  const stack: Array<[number, number]> = [[0, points.length - 1]]
  while (stack.length > 0) {
    const [first, last] = stack.pop()!
    let farthest = -1
    let farthestDistance = tolerance
    for (let index = first + 1; index < last; index++) {
      const distance = distanceToSegment(points[index], points[first], points[last])
      if (distance > farthestDistance) {
        farthest = index
        farthestDistance = distance
      }
    }
    if (farthest !== -1) {
      keep[farthest] = true
      stack.push([first, farthest], [farthest, last])
    }
  }
  return points.filter((_, index) => keep[index])
}

/** Raw pointer points (already on the grid) as a stroke ready to send: clamped, simplified and whole numbers. */
export function makeStroke(points: readonly Point[], color: number, width: number, limits: DrawingLimits): Stroke {
  const { grid, simplifyTolerance } = limits
  const clamped = points.map(([x, y]): Point => [Math.max(0, Math.min(grid.width, x)), Math.max(0, Math.min(grid.height, y))])
  return { color, width, points: encodePoints(simplify(clamped, simplifyTolerance)) }
}

export function countPoints(strokes: readonly Stroke[]): number {
  return strokes.reduce((sum, stroke) => sum + stroke.points.length / 2, 0)
}

const isInteger = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value)

/**
 * What is wrong with a drawing a phone sent, or null when it can be kept. Only points, a pen and a width are
 * accepted: never SVG, HTML or anything else, and never more than the limits.
 */
export function strokesProblem(strokes: unknown, limits: DrawingLimits): string | null {
  const { grid, pens, widths, maxStrokes, maxPoints, maxBytes } = limits
  if (!Array.isArray(strokes))
    return 'not a list'
  if (strokes.length > maxStrokes)
    return 'too many strokes'
  let points = 0
  for (const stroke of strokes) {
    if (typeof stroke !== 'object' || stroke === null || Array.isArray(stroke))
      return 'a stroke is not an object'
    const keys = Object.keys(stroke)
    if (keys.length !== 3 || !keys.every(key => key === 'color' || key === 'width' || key === 'points'))
      return 'a stroke has unknown fields'
    const { color, width, points: values } = stroke as Record<string, unknown>
    if (!isInteger(color) || color < 0 || color >= pens)
      return 'unknown pen'
    if (!isInteger(width) || width < 0 || width >= widths)
      return 'unknown width'
    if (!Array.isArray(values) || values.length < 2 || values.length % 2 !== 0 || !values.every(isInteger))
      return 'points must be pairs of whole numbers'
    points += values.length / 2
    if (points > maxPoints)
      return 'too many points'
    if (decodePoints(values).some(([x, y]) => x < 0 || y < 0 || x > grid.width || y > grid.height))
      return 'a point is off the grid'
  }
  if (JSON.stringify(strokes).length > maxBytes)
    return 'too large'
  return null
}
