import type { GridDay, Point, Surge } from './types'

/** Reads a line of points at a moment. Before the first point and after the last, it stays level. */
export function along(points: readonly Point[], second: number): number {
  const next = points.findIndex(([at]) => at >= second)
  if (next === -1)
    return points.at(-1)![1]
  if (next === 0)
    return points[0]![1]

  const [startsAt, from] = points[next - 1]!
  const [endsAt, to] = points[next]!
  const progress = (second - startsAt) / (endsAt - startsAt)
  return from + (to - from) * progress
}

/** What one surge adds: a smooth climb to the top, then a slow fade. */
export function surgeAt(surge: Surge, second: number): number {
  const into = second - surge.at
  if (into < 0)
    return 0
  if (into < surge.rise)
    return surge.size * (1 - Math.cos(Math.PI * into / surge.rise)) / 2
  return surge.size * Math.exp(-(into - surge.rise) / surge.fade)
}

/** What the country wants, before any towns go dark. This is the forecast, and the forecast is always right. */
export function demandAt(day: GridDay, second: number): number {
  let wanted = along(day.demand, second)
  for (const surge of day.surges)
    wanted += surgeAt(surge, second)
  return wanted
}

/** The surge that has started and has not died down yet, if there is one. The latest wins when two overlap. */
export function surgeNow(day: GridDay, second: number): Surge | undefined {
  return day.surges.findLast(surge => second >= surge.at && second < surge.at + surge.rise + surge.fade)
}

export function nextSurge(day: GridDay, second: number): Surge | undefined {
  return day.surges.find(surge => surge.at > second)
}
