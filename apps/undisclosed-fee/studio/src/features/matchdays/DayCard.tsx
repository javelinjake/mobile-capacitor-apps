import type { DayQuestion, DayView } from '@/lib/api'
import { Link } from 'react-router'
import { dayLabel, words } from '@/lib/format'
import { useSetDay, useSwaps } from './queries'

function QuestionLine({ q }: { q: DayQuestion }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="badge badge-ghost badge-sm">{words(q.topic)}</span>
      {q.difficulty ? <span className="badge badge-outline badge-sm">{q.difficulty}</span> : null}
      {q.listBased ? <span className="badge badge-outline badge-sm">list</span> : null}
      <Link to={`/questions/${encodeURIComponent(q.id)}`} className="link link-hover min-w-0 truncate">{q.prompt}</Link>
    </span>
  )
}

/** What could stand in for one question without breaking a rule. Picking one swaps it in. */
function Swaps({ day, out, onDone }: { day: DayView, out: DayQuestion, onDone: () => void }) {
  const swaps = useSwaps(day.day, out.id)
  const set = useSetDay()
  if (swaps.isPending)
    return <p className="text-sm text-base-content/60">Finding questions that fit...</p>
  if (swaps.isError)
    return <p className="text-sm text-error">{swaps.error.message}</p>
  if (swaps.data.length === 0)
    return <p className="text-sm text-base-content/60">No approved question fits here without breaking a rule.</p>
  return (
    <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-field border border-base-300 p-2">
      {swaps.data.map(q => (
        <li key={q.id} className="flex items-center gap-2 text-sm">
          <button
            type="button"
            className="btn btn-primary btn-xs"
            disabled={set.isPending}
            onClick={() => set.mutate({ day: day.day, questions: day.questions.map(d => (d.id === out.id ? q.id : d.id)) }, { onSuccess: onDone })}
          >
            Use
          </button>
          <QuestionLine q={q} />
        </li>
      ))}
    </ul>
  )
}

/** One matchday: its five questions, what rule it breaks if any, and what can be done to it. */
export function DayCard({ day, active, replacing, onReplace, onReshuffle, onClear, busy }: {
  day: DayView
  active: boolean
  /** The question being swapped out, if any. */
  replacing: string | null
  onReplace: (id: string | null) => void
  onReshuffle: () => void
  onClear: (onwards: boolean) => void
  busy: boolean
}) {
  return (
    <section
      aria-label={day.day}
      className={`flex flex-col gap-2 rounded-box border bg-base-100 p-3 ${active ? 'border-primary' : day.problems.length > 0 ? 'border-warning/60' : 'border-base-300'}`}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{dayLabel(day.day)}</h2>
        {day.locked ? <span className="badge badge-neutral badge-sm">played</span> : null}
        {!day.locked
          ? (
              <span className="ml-auto flex gap-1">
                <button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={onReshuffle}>Reshuffle</button>
                <button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={() => onClear(false)}>Clear</button>
                <button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={() => onClear(true)}>Clear from here on</button>
              </span>
            )
          : null}
      </header>
      {day.problems.length > 0
        ? <ul role="status" className="alert alert-warning flex flex-col items-start gap-0 text-sm">{day.problems.map(p => <li key={p}>{p}</li>)}</ul>
        : null}
      <ol className="flex flex-col gap-1">
        {day.questions.map(q => (
          <li key={q.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-sm">
              <QuestionLine q={q} />
              {!day.locked
                ? (
                    <button type="button" className="btn btn-ghost btn-xs ml-auto shrink-0" aria-expanded={replacing === q.id} onClick={() => onReplace(replacing === q.id ? null : q.id)}>
                      {replacing === q.id ? 'Keep it' : 'Swap'}
                    </button>
                  )
                : null}
            </div>
            {replacing === q.id ? <Swaps day={day} out={q} onDone={() => onReplace(null)} /> : null}
          </li>
        ))}
      </ol>
    </section>
  )
}
