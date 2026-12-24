/** Round numbers for a chart's side axis: three to five lines, on steps a person would choose. */
const TIME_STEPS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200]

function niceStep(rough: number, time: boolean) {
  if (time)
    return TIME_STEPS.find(s => s >= rough) ?? Math.ceil(rough / 3600) * 3600
  const size = 10 ** Math.floor(Math.log10(rough))
  return [1, 2, 2.5, 5, 10].map(n => n * size).find(s => s >= rough)!
}

/** `whole` for counts, which have no halves; `time` for seconds, which people read in quarters of a minute. */
export function axisTicks(values: number[], kind: 'number' | 'whole' | 'time' = 'number') {
  const low = Math.min(...values)
  const high = Math.max(...values)
  // A flat line still needs room above and below it.
  const spread = Math.max(high - low, Math.abs(high) * 0.1, kind === 'number' ? 0.5 : 2)
  const step = Math.max(niceStep(spread / 3, kind === 'time'), kind === 'number' ? 0 : 1)
  const wholeStep = kind === 'whole' ? Math.ceil(step) : step
  const from = Math.max(0, Math.floor(low / wholeStep) * wholeStep)
  const ticks = [from]
  while (ticks.at(-1)! < high || ticks.length < 3)
    ticks.push(Math.round((from + ticks.length * wholeStep) * 1000) / 1000)
  return ticks
}

/** Where `value` sits between two ends, as a percentage. A single moment sits in the middle. */
export function percentAlong(value: number, from: number, to: number) {
  return to === from ? 50 : (value - from) / (to - from) * 100
}

/** The point closest to a place along the chart, for a finger that lands between two. */
export function nearestPoint(positions: number[], at: number) {
  return positions.reduce((best, p, i) => Math.abs(p - at) < Math.abs(positions[best]! - at) ? i : best, 0)
}
