import type { PointerEvent } from 'react'
import { useId, useState } from 'react'
import { nearestPoint, percentAlong } from '@/lib/chart'

export interface ChartPoint {
  id: string
  at: number
  value: number
  /** When, what and how it was reached, as the readout above the plot writes them. */
  label: string
  text: string
  detail: string
}

/** More points than this and the dots run together at 320 px, so only the best and the picked one are drawn. */
const MAX_DOTS = 24

/**
 * One measure over time, drawn in ink on the blueprint. Touching the plot moves the readout to the nearest point; it
 * starts on the latest. The readout only enhances: `summary` names the chart for a screen reader, and the page lists
 * every session in words beneath it.
 */
export function LineChart({ points, ticks, tickText, summary }: {
  points: ChartPoint[]
  ticks: number[]
  tickText: (value: number) => string
  summary: string
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const labelId = useId()
  const [first, last] = [points[0]!, points.at(-1)!]
  const [low, high] = [ticks[0]!, ticks.at(-1)!]
  const x = points.map(p => percentAlong(p.at, first.at, last.at))
  const y = points.map(p => 100 - percentAlong(p.value, low, high))
  const best = points.reduce((b, p, i) => p.value > points[b]!.value ? i : b, 0)
  const found = points.findIndex(p => p.id === picked)
  const current = found < 0 ? points.length - 1 : found
  const shown = points[current]!

  function pick(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'pointermove' && event.pointerType !== 'mouse' && !event.buttons)
      return
    const box = event.currentTarget.getBoundingClientRect()
    setPicked(points[nearestPoint(x, (event.clientX - box.left) / Math.max(1, box.width) * 100)]!.id)
  }

  return (
    <figure className="p-4">
      <figcaption id={labelId} className="mb-3 min-h-20">
        <span className="measure block">{shown.label}</span>
        <strong className="block text-3xl leading-tight">{shown.text}</strong>
        <span className="block truncate text-sm">{shown.detail}</span>
      </figcaption>
      <div className="chart">
        <div className="chart-scale" style={{ width: `${Math.max(...ticks.map(t => tickText(t).length))}ch` }} aria-hidden="true">
          {ticks.map(t => <span key={t} style={{ top: `${100 - percentAlong(t, low, high)}%` }}>{tickText(t)}</span>)}
        </div>
        <div className="chart-plot" role="img" aria-label={summary} onPointerDown={pick} onPointerMove={pick}>
          {ticks.map(t => <span key={t} className="chart-line" style={{ top: `${100 - percentAlong(t, low, high)}%` }} />)}
          <span className="chart-cursor" style={{ left: `${x[current]}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points.map((_, i) => `${x[i]},${y[i]}`).join(' ')} vectorEffect="non-scaling-stroke" />
          </svg>
          {points.map((p, i) => (points.length <= MAX_DOTS || i === best || i === current) && (
            <span key={p.id} className={`chart-dot ${i === best ? 'chart-best' : ''} ${i === current ? 'chart-current' : ''}`} style={{ left: `${x[i]}%`, top: `${y[i]}%` }} />
          ))}
          <span className="chart-label" aria-hidden="true" style={{ left: `${x[best]}%`, top: `${y[best]}%`, transform: `translate(-${x[best]}%, -1.6rem)` }}>Best</span>
        </div>
      </div>
      <div className="chart-dates measure" aria-hidden="true">
        <span>{first.label}</span>
        <span>{last.label}</span>
      </div>
    </figure>
  )
}
