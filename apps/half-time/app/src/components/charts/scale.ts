import type { Day } from '@ld/half-time-core'
import { demandAt } from '@ld/half-time-core'

export interface Size { width: number, height: number }

const round = (value: number) => Math.round(value * 10) / 10

function lineThrough(points: [x: number, y: number][]): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${round(x)} ${round(y)}`).join('')
}

/** Room above the highest point for a kettle, and below the lowest for the line itself. */
const ABOVE = 8
const BELOW = 4
/** A day that hardly changes is not stretched to look like a drama. */
const LEAST_SPAN = 5

/** Where a moment and an amount of power go on a day’s demand chart. Each day has its own scale. */
export interface DemandScale {
  x: (second: number) => number
  y: (gigawatts: number) => number
}

export function demandScale(day: Day, { width, height }: Size): DemandScale {
  const wanted = Array.from({ length: day.seconds + 1 }, (_, second) => demandAt(day, second))
  const lowest = Math.floor(Math.min(...wanted)) - 1
  const highest = Math.max(lowest + LEAST_SPAN, Math.ceil(Math.max(...wanted)))
  const perGigawatt = (height - ABOVE - BELOW) / (highest - lowest)
  return {
    x: second => second / day.seconds * width,
    // Far more power than anyone wants still stays on the chart, along its edge.
    y: gigawatts => Math.min(height - BELOW, Math.max(BELOW, height - BELOW - (gigawatts - lowest) * perGigawatt)),
  }
}

/** The forecast, a point for each second. It is always right. */
export function forecastPath(day: Day, scale: DemandScale): string {
  return lineThrough(Array.from({ length: day.seconds + 1 }, (_, second) => [scale.x(second), scale.y(demandAt(day, second))]))
}

/** The power made so far, a point for each second. */
export function madePath(made: readonly number[], scale: DemandScale): string {
  return lineThrough(made.map((gigawatts, second) => [scale.x(second), scale.y(gigawatts)]))
}

/** The dial’s chart runs this far either side of 50. The blackout line is just inside it. */
const HERTZ_EACH_WAY = 1.4
const EDGE = 3

export function hertzY(hertz: number, height: number): number {
  const y = height / 2 - (hertz - 50) * (height / 2 / HERTZ_EACH_WAY)
  return round(Math.min(height - EDGE, Math.max(EDGE, y)))
}

/** Frequency through a whole day, a point for each second. */
export function hertzPath(hertz: readonly number[], { width, height }: Size): string {
  const last = Math.max(1, hertz.length - 1)
  return lineThrough(hertz.map((value, second) => [second / last * width, hertzY(value, height)]))
}
