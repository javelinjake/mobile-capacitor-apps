import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useServerNow } from '@ld/react-utils'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { WeekdayPicker } from '@/components/WeekdayPicker'
import { DayEditor } from '@/features/programmes/DayEditor'
import { SaveError } from '@/features/workout/SaveError'
import { suggestionStats } from '@/lib/workout/engine'
import { reasonLabel } from '@/lib/workout/model'
import { isFinished, isLighterWeek, nextTrainingDay, roundLabel, roundsDone, upNext } from '@/lib/workout/programme'

const REVIEW_DAYS = 28
const DAY = 86_400_000

export function ProgrammePage() {
  const { id } = useParams()
  const { library, workout, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  // Offline personal records use device epoch time, read through the shared clock hook (never in a render path directly).
  const now = useServerNow(undefined, 60_000)
  const [confirm, setConfirm] = useState<'own' | 'delete' | null>(null)
  const programme = library.programmes.find(p => p.id === id)
  if (!programme)
    return <Navigate to="/programmes" replace />
  const busy = saving || stale
  const next = upNext(programme)
  const finished = isFinished(programme)
  const active = library.activeProgrammeId === programme.id
  const when = nextTrainingDay(programme.weekdays, new Date(now).getDay())
  const stats = suggestionStats(library.history, { since: now - REVIEW_DAYS * DAY, programmeId: programme.id })
  const answered = stats.accepted + stats.changed
  const queue = programme.queue.map(q => programme.days.find(d => d.id === q)!).filter(Boolean)

  return (
    <>
      <AppBar title="Programme" onHome={() => navigate('/')} onBack={() => navigate('/programmes')} />
      <ScreenContent>
        <h1 className="headline">
          {programme.name}
          .
          {' '}
          <span>{programme.paused ? 'Paused.' : finished ? 'Every round done.' : next ? `${next.name} is up next.` : 'Add a day to begin.'}</span>
        </h1>
        {programme.origin === 'library' && (
          <div className="mb-5 border border-base-300 bg-base-100 p-4">
            <p className="measure">From the library</p>
            <p className="mt-1">Swap exercises and pick your days freely. Changing days, sets or reps makes your own copy; the library programme stays as written.</p>
            <button type="button" className="btn btn-outline mt-3 w-full" disabled={busy} onClick={() => setConfirm('own')}>Make my own copy</button>
          </div>
        )}
        <section className="drawing-frame border border-base-300 bg-base-100" aria-labelledby="schedule-heading">
          <div className="title-strip measure">
            <h2 id="schedule-heading">Schedule</h2>
            <span>{`${roundLabel(programme)}${isLighterWeek(programme) ? ' · lighter week' : ''}`}</span>
          </div>
          <div className="p-4">
            <p className="measure">Training days</p>
            <div className="mt-2"><WeekdayPicker label="Training days" value={programme.weekdays} disabled={busy} onChange={weekdays => void commit({ kind: 'programme-update', programmeId: programme.id, patch: { weekdays } }, library.revision)} /></div>
            <p className="mt-3 text-sm">{when ? `Next training day: ${when}. A missed day waits; nothing is skipped.` : 'Pick your usual days. The next unfinished day is always up next, whatever the date.'}</p>
            <label className="measure mt-4 block">
              Length
              <select className="select mt-1 w-full" value={programme.weeks ?? ''} disabled={busy} onChange={e => void commit({ kind: 'programme-update', programmeId: programme.id, patch: { weeks: e.target.value ? Number(e.target.value) : null } }, library.revision)}>
                <option value="">No end</option>
                {[...new Set([4, 6, 8, 10, 12, ...(programme.weeks ? [programme.weeks] : [])])].filter(n => n > roundsDone(programme) || n === programme.weeks).sort((a, b) => a - b).map(n => <option key={n} value={n}>{`${n} rounds, then a round-up`}</option>)}
              </select>
            </label>
            <label className="measure mt-4 block">
              Lighter weeks, about 10% off
              <select className="select mt-1 w-full" value={programme.lighterEvery ?? ''} disabled={busy} onChange={e => void commit({ kind: 'programme-update', programmeId: programme.id, patch: { lighterEvery: e.target.value ? Number(e.target.value) : null } }, library.revision)}>
                <option value="">None</option>
                {[4, 5, 6, 8].map(n => <option key={n} value={n}>{`Every ${n}th round`}</option>)}
              </select>
            </label>
            <div className="mt-4 grid gap-2">
              {!active && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void commit({ kind: 'programme-activate', programmeId: programme.id }, library.revision)}>Show on Today</button>}
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void commit({ kind: 'programme-update', programmeId: programme.id, patch: { paused: !programme.paused } }, library.revision)}>{programme.paused ? 'Resume programme' : 'Pause programme'}</button>
            </div>
          </div>
        </section>

        {!finished && (
          <section className="drawing-frame mt-5 border border-base-300 bg-base-100" aria-labelledby="queue-heading">
            <div className="title-strip measure">
              <h2 id="queue-heading">This round</h2>
              <span>{`${queue.length} to go`}</span>
            </div>
            <ol>
              {queue.map((day, i) => (
                <li key={day.id} className="flex items-center justify-between gap-2 border-b border-dashed border-base-300 p-4 last:border-b-0">
                  <span>
                    <span className="measure block">{i === 0 ? 'Up next' : `Then ${i + 1}`}</span>
                    <strong className="text-lg">{day.name}</strong>
                  </span>
                  {i > 0 && <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void commit({ kind: 'programme-bring-forward', programmeId: programme.id, dayId: day.id }, library.revision)}>{`Do ${day.name} next`}</button>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <h2 className="measure mt-6">Days</h2>
        {programme.days.map((day, i) => <DayEditor key={`${day.id}-${day.name}`} programme={programme} day={day} index={i} now={now} />)}
        {programme.origin === 'mine' && (
          <button type="button" className="btn btn-outline mt-5 w-full bg-base-100" disabled={busy || programme.days.length >= 14} onClick={() => void commit({ kind: 'programme-day-add', programmeId: programme.id, name: `Day ${String.fromCharCode(65 + programme.days.length)}` }, library.revision)}>Add a day</button>
        )}

        <section className="mt-6 border border-base-300 bg-base-100 p-4" aria-labelledby="review-heading">
          <h2 id="review-heading" className="font-bold text-lg">Suggested weights · last four weeks</h2>
          {answered || stats.skipped
            ? (
                <>
                  <p className="mt-1">{`${stats.accepted} taken · ${stats.changed} changed · ${stats.skipped} skipped, over ${stats.sessions} ${stats.sessions === 1 ? 'session' : 'sessions'}.`}</p>
                  {stats.reasons.length > 0 && <p className="mt-1 text-sm">{`Why you changed them: ${stats.reasons.map(([reason, n]) => `${reasonLabel[reason].toLowerCase()} ${n}`).join(', ')}.`}</p>}
                  {answered > 0 && <p className="measure mt-1">{`${Math.round(stats.accepted / answered * 100)}% of suggestions taken`}</p>}
                </>
              )
            : <p className="mt-1">Nothing yet. Each set you log from this programme counts here, on this device only.</p>}
        </section>
        <button type="button" className="btn btn-outline mt-6 w-full text-error" disabled={busy} onClick={() => setConfirm('delete')}>Delete programme</button>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          {workout
            ? <Link className="btn btn-primary drawing-frame w-full" to="/workout">Resume workout →</Link>
            : finished
              ? <Link className="btn btn-primary drawing-frame w-full" to={`/programmes/${programme.id}/round-up`}>See your round-up →</Link>
              : (
                  <button
                    type="button"
                    className="btn btn-primary drawing-frame w-full"
                    disabled={busy || !next?.slots.length}
                    onClick={async () => {
                      if (next && await commit({ kind: 'programme-start', programmeId: programme.id, dayId: next.id }, library.revision))
                        navigate('/workout')
                    }}
                  >
                    {next ? `Start ${next.name} →` : programme.paused ? 'Paused' : 'Add a day'}
                  </button>
                )}
        </div>
      </ScreenFooter>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'own' ? 'Make your own copy?' : `Delete ${programme.name}?`}
        body={confirm === 'own'
          ? 'You can then change days, sets and reps. Your schedule and history carry on; the library version stays as written.'
          : 'This removes the plan from this device. Finished workouts stay in History.'}
        confirmLabel={confirm === 'own' ? 'Make my copy' : 'Delete'}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm === 'own')
            await commit({ kind: 'programme-own', programmeId: programme.id }, library.revision)
          else if (await commit({ kind: 'programme-delete', programmeId: programme.id }, library.revision))
            navigate('/programmes', { replace: true })
          setConfirm(null)
        }}
      />
    </>
  )
}
