import type { MatchReport, ReportMoment } from '@ld/pixel-pitch-core'
import { useMemo } from 'react'
import { missedMoments, traceFor } from '../../replays/from-live'
import { liveLine } from './live-line'

/**
 * What the manager did in the match's live moment or Big Chance: where their shot went, how far the run got, a retry,
 * or that it was let go or ran out. A go with a shot to show can be watched: a scored one (or a save they missed) is
 * the report's own moment; a missed penalty or free kick gets one of its own.
 */
export function LiveMoments({ report, chances, onWatch }: { report: MatchReport, chances: readonly ReportMoment[], onWatch: (moments: readonly ReportMoment[], start: number) => void }) {
  const rows = useMemo(() => {
    const missed = missedMoments(report, liveLine)
    return [...report.live ?? []]
      .sort((a, b) => a.minute - b.minute)
      .map((trace) => {
        const own = chances.find(moment => traceFor(report, moment) === trace)
        const extra = missed.find(moment => traceFor(report, moment) === trace)
        return { trace, watch: own ? { moments: chances, start: chances.indexOf(own) } : extra ? { moments: [extra], start: 0 } : null }
      })
  }, [report, chances])
  if (rows.length === 0)
    return null
  return (
    <div className="flex flex-col gap-1.5" aria-label="Your moment">
      <h3 className="font-display text-xs text-muted">Your moment</h3>
      {rows.map(({ trace, watch }) => (
        <div key={`${trace.kind}:${trace.minute}`} className="flex items-center gap-2">
          <p className="flex-1 text-lg leading-snug">
            <span className="text-muted">{`${trace.minute}′ `}</span>
            {liveLine(trace)}
          </p>
          {watch ? <button type="button" className="btn btn-outline btn-sm h-10 text-base" onClick={() => onWatch(watch.moments, watch.start)}>Watch</button> : null}
        </div>
      ))}
    </div>
  )
}
