import { ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { useState } from 'react'
import { useShortcut } from '@/hooks/useShortcut'
import { DayCard } from './DayCard'
import { useCalendar, useClear, useFill, useReshuffle } from './queries'

/**
 * The calendar: days to come first, played days folded away. J and K move between days; R reshuffles the one in focus.
 * Fill adds days after the last one under the usual rules.
 */
export function MatchdayCalendar() {
  const calendar = useCalendar()
  const fill = useFill()
  const reshuffle = useReshuffle()
  const clear = useClear()
  const [count, setCount] = useState(7)
  const [focus, setFocus] = useState(0)
  const [replacing, setReplacing] = useState<{ day: string, id: string } | null>(null)
  const [clearing, setClearing] = useState<{ day: string, onwards: boolean } | null>(null)
  const ahead = calendar.data?.days.filter(d => !d.locked) ?? []
  const played = calendar.data?.days.filter(d => d.locked) ?? []
  const busy = fill.isPending || reshuffle.isPending || clear.isPending
  const at = Math.min(focus, Math.max(0, ahead.length - 1))
  const show = (index: number) => {
    setFocus(index)
    document.querySelector(`[aria-label="${ahead[index]?.day}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  useShortcut('j', () => show(Math.min(ahead.length - 1, at + 1)), { enabled: ahead.length > 0 })
  useShortcut('k', () => show(Math.max(0, at - 1)), { enabled: ahead.length > 0 })
  useShortcut('r', () => reshuffle.mutate(ahead[at]!.day), { enabled: ahead.length > 0 && !busy })

  if (calendar.isPending)
    return <LoadingState message="Reading the calendar..." inline />
  if (calendar.isError)
    return <ErrorState title="Could not read the matchdays" body={calendar.error.message} />
  const c = calendar.data
  const broken = ahead.filter(d => d.problems.length > 0).length
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3 rounded-box border border-base-300 bg-base-100 p-3">
        <div className="text-sm">
          <div>{`${ahead.length} day${ahead.length === 1 ? '' : 's'} to come${ahead.length > 0 ? `, to ${ahead.at(-1)!.day}` : ''}. ${c.available} approved questions on no day yet.`}</div>
          <div className="text-base-content/60">{`Each day: ${c.rules.perDay} questions, ${c.rules.minTopics}+ topics, at most ${c.rules.maxListBased} from a list, nothing a question is about twice within ${c.rules.cooldownDays} days. J/K move, R reshuffles.`}</div>
        </div>
        <form
          className="ml-auto flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            fill.mutate(count)
          }}
        >
          <label htmlFor="fill-days" className="flex flex-col gap-1 text-xs text-base-content/70">
            Days to add
            <input id="fill-days" type="number" min={1} max={366} className="input input-sm w-20" value={count} onChange={event => setCount(Number(event.target.value) || 1)} />
          </label>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || c.available < c.rules.perDay}>{fill.isPending ? 'Filling...' : 'Fill'}</button>
        </form>
      </div>
      {broken > 0 ? <div role="status" className="alert alert-warning text-sm">{`${broken} day${broken === 1 ? ' breaks' : 's break'} a rule. Swap a question or reshuffle the day.`}</div> : null}

      {ahead.length === 0
        ? <EmptyState title="No matchdays to come" body={c.available >= c.rules.perDay ? 'Fill some days from the approved questions.' : 'Approve more questions first: a day needs five.'} />
        : (
            <div className="flex flex-col gap-3">
              {ahead.map((day, i) => (
                <DayCard
                  key={day.day}
                  day={day}
                  active={i === at}
                  busy={busy}
                  replacing={replacing?.day === day.day ? replacing.id : null}
                  onReplace={id => setReplacing(id ? { day: day.day, id } : null)}
                  onReshuffle={() => reshuffle.mutate(day.day)}
                  onClear={onwards => setClearing({ day: day.day, onwards })}
                />
              ))}
            </div>
          )}

      {played.length > 0
        ? (
            <details className="rounded-box border border-base-300 px-3 py-2">
              <summary className="cursor-pointer text-sm">{`Played (${played.length} days, locked)`}</summary>
              <div className="mt-3 flex flex-col gap-3">
                {[...played].reverse().map(day => <DayCard key={day.day} day={day} active={false} busy replacing={null} onReplace={() => {}} onReshuffle={() => {}} onClear={() => {}} />)}
              </div>
            </details>
          )
        : null}

      <ConfirmDialog
        open={clearing !== null}
        title={clearing?.onwards ? `Clear every day from ${clearing.day}?` : `Clear ${clearing?.day}?`}
        body="Their questions go back to approved, ready to be used again. Undo puts the days back."
        confirmLabel="Clear"
        onCancel={() => setClearing(null)}
        onConfirm={() => {
          if (clearing)
            clear.mutate(clearing)
          setClearing(null)
        }}
      />
    </div>
  )
}
