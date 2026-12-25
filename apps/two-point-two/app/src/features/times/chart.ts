/** The chart's own size, in the units it is drawn in. */
export const CHART = { width: 322, height: 186, left: 14, right: 301, top: 34, bottom: 150 } as const
/** A time slower than this many times the target is drawn at the top, or one bad go would flatten all the others. */
const TALLEST = 2.2

export interface Dot {
  x: number
  /** Undefined is a lost wheel, which has no time to be at. */
  y?: number
  time: number | null
  /** Between two lost wheels, or the only one: a line cannot show it. */
  isAlone?: boolean
}

export interface Plot {
  dots: Dot[]
  /** Each run of goes with no lost wheel in it, as points for a line. */
  runs: string[]
  targetY: number
}

/** Where every go sits. The target is always on the chart, near the bottom, so the line can be seen coming down to it. */
export function plotTimes(times: readonly (number | null)[], target: number): Plot {
  const finished = times.filter(time => time !== null)
  const low = Math.min(target, ...finished)
  const high = Math.min(target * TALLEST, Math.max(target * 1.15, ...finished))
  const { left, right, top, bottom } = CHART
  const yOf = (time: number) => bottom - (Math.min(time, high) - low) / (high - low) * (bottom - top)
  const xOf = (index: number) => times.length === 1 ? right : left + (right - left) * index / (times.length - 1)
  const dots = times.map((time, index): Dot => time === null ? { x: xOf(index), time } : { x: xOf(index), y: yOf(time), time })

  const runs: string[][] = [[]]
  for (const { x, y } of dots) {
    if (y === undefined)
      runs.push([])
    else
      runs.at(-1)!.push(`${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`)
  }
  dots.forEach((dot, index) => {
    dot.isAlone = dot.y !== undefined && dots[index - 1]?.y === undefined && dots[index + 1]?.y === undefined
  })
  return { dots, runs: runs.filter(run => run.length > 1).map(run => run.join(' ')), targetY: yOf(target) }
}

/** The go nearest to a finger, from how far across the chart it is, 0 to 1. */
export function nearestDot(dots: readonly Dot[], across: number): number {
  const x = across * CHART.width
  return dots.reduce((nearest, dot, index) => Math.abs(dot.x - x) < Math.abs(dots[nearest]!.x - x) ? index : nearest, 0)
}
