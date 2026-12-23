import type { TrainingWeek } from '@/lib/workout/progress'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { dayLabel } from '@/lib/dates'
import { patternLabel } from '@/lib/workout/measures'
import { setsByPattern } from '@/lib/workout/progress'

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Training days week by week, and under them the sets of whichever week is picked. It opens on the latest week with work in it. */
export function TrainingWeeks({ weeks }: { weeks: TrainingWeek[] }) {
  const { library } = useWorkout()
  const [picked, setPicked] = useState<number | null>(null)
  const week = weeks.find(w => w.start === picked) ?? weeks.findLast(w => w.days) ?? weeks.at(-1)!
  const patterns = setsByPattern(week.sessions, library.custom)
  const most = Math.max(1, ...patterns.map(p => p.sets))
  const name = (w: TrainingWeek) => w === weeks.at(-1) ? 'This week' : `Week of ${dayLabel(w.start)}`

  return (
    <>
      <section className="drawing-frame border border-base-300 bg-base-100" aria-labelledby="days-heading">
        <div className="title-strip measure">
          <h2 id="days-heading">Training days</h2>
          <span>{`Last ${weeks.length} weeks`}</span>
        </div>
        <div className="week-columns" role="group" aria-label="Training days each week. Pick a week to see its sets.">
          {weeks.map(w => (
            <button key={w.start} type="button" className="week-column" aria-pressed={w === week} aria-label={`${name(w)}: ${count(w.days, 'day')}, ${count(w.sets, 'set')}`} onClick={() => setPicked(w.start)}>
              <span className="week-bar-space">
                <span className="tabular-nums">{w.days}</span>
                {w.days > 0 && <span className="week-bar" style={{ height: `${w.days / 7 * 100}%` }} />}
              </span>
              <span className="week-name">{dayLabel(w.start)}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="sets-heading">
        <div className="title-strip measure">
          <h2 id="sets-heading">Sets by movement</h2>
          <span>{name(week)}</span>
        </div>
        <dl className="p-4 grid gap-2">
          {patterns.map(({ pattern, sets }) => (
            <div key={pattern ?? 'other'} className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
              <dt className="text-sm font-bold">{pattern ? patternLabel[pattern] : 'Other'}</dt>
              <dd className="flex items-center gap-2">
                <span className="pattern-bar" style={{ width: `calc((100% - 2.5rem) * ${sets / most})` }} aria-hidden="true" />
                <span className="tabular-nums text-sm">{sets}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
