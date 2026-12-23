import type { ExerciseRef } from '@/lib/workout/measures'
import type { ExerciseSession } from '@/lib/workout/progress'
import type { RecordKind } from '@/lib/workout/records'
import { useServerNow } from '@ld/react-utils'
import { useState } from 'react'
import { LineChart } from '@/components/LineChart'
import { axisTicks } from '@/lib/chart'
import { dateLabel } from '@/lib/dates'
import { recordLabel, score, scoreText } from '@/lib/workout/records'
import { clockText, displaySet, kgNumber } from '@/lib/workout/set-values'

const DAY = 86_400_000
const RANGES = [{ days: 90, label: '3 months' }, { days: 365, label: '1 year' }, { days: null, label: 'All' }] as const

/** The chart for one exercise. With one session there is nothing to join up, so it says so instead of drawing a dot. */
export function ExerciseChart({ exercise, kind, sessions }: { exercise: ExerciseRef, kind: RecordKind, sessions: ExerciseSession[] }) {
  const now = useServerNow(undefined, 60_000)
  const [range, setRange] = useState<number | null>(null)
  const all = sessions.filter(s => s.value !== null)
  const inRange = (days: number | null) => days === null ? all : all.filter(s => now - s.at <= days * DAY)
  // Only offer a shorter range that leaves something out and still has a line to draw.
  const choices = RANGES.filter(r => r.days === null || (inRange(r.days).length > 1 && inRange(r.days).length < all.length))
  const shown = inRange(choices.some(c => c.days === range) ? range : null)
  const label = recordLabel(kind, exercise)
  const inKg = kind === 'estimate' || kind === 'load'
  const points = shown.map((s) => {
    const top = s.sets.find(set => score(kind, set, exercise) === s.value)
    return { id: s.workout.id, at: s.at, value: inKg ? s.value! / 1000 : s.value!, label: dateLabel(s.at), text: scoreText(kind, s.value!), detail: top ? `Best set ${displaySet(top.actual, exercise)}` : '' }
  })

  return (
    <section className="drawing-frame border border-base-300 bg-base-100" aria-labelledby="chart-heading">
      <div className="title-strip measure">
        <h2 id="chart-heading">{label}</h2>
        <span>{`${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'}`}</span>
      </div>
      {choices.length > 1 && (
        <div role="group" aria-label="How far back" className="flex gap-2 px-4 pt-4">
          {choices.map(c => <button key={c.label} type="button" className={`btn min-h-11 px-3 ${range === c.days ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={range === c.days} onClick={() => setRange(c.days)}>{c.label}</button>)}
        </div>
      )}
      {points.length > 1
        ? (
            <LineChart
              points={points}
              ticks={axisTicks(points.map(p => p.value), kind === 'time' ? 'time' : kind === 'reps' ? 'whole' : 'number')}
              tickText={value => kind === 'time' ? clockText(value) : inKg ? kgNumber(value * 1000) : String(value)}
              summary={`${label} for ${exercise.name} over ${points.length} sessions, from ${points[0]!.text} on ${points[0]!.label} to ${points.at(-1)!.text} on ${points.at(-1)!.label}. Every session is listed below.`}
            />
          )
        : (
            <div className="p-4">
              {points[0] && <strong className="block text-3xl">{points[0].text}</strong>}
              <p className="mt-1 text-sm">{points[0] ? 'One session so far. The line starts with your second.' : 'Nothing to draw yet.'}</p>
            </div>
          )}
      {kind === 'estimate' && <p className="border-t border-dashed border-base-300 p-4 text-sm">Worked out from your best set of 12 reps or fewer each session. It is a guide, not a weight to try.</p>}
    </section>
  )
}
