import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { SessionRecords } from '@/features/workout/SessionRecords'
import { SessionTotals } from '@/features/workout/SessionTotals'
import { SetRows } from '@/features/workout/SetRows'
import { dateLabel, timeLabel } from '@/lib/dates'
import { groupLabel } from '@/lib/workout/groups'
import { previousLoadChange, sessionTotals } from '@/lib/workout/library'
import { setCount } from '@/lib/workout/model'
import { isFinished } from '@/lib/workout/programme'
import { displaySet } from '@/lib/workout/set-values'

/** Sessions shown at a time: about two months of training. */
const PAGE = 30

export function HistoryPage() {
  const { library } = useWorkout()
  const navigate = useNavigate()
  const [exercise, setExercise] = useState('')
  const [shown, setShown] = useState(PAGE)
  const exercises = [...new Map(library.history.flatMap(w => w.moves.map(m => [m.exercise.id, m.exercise] as const))).values()]
  const sessions = [...library.history].reverse().filter(w => !exercise || w.moves.some(m => m.exercise.id === exercise))
  return (
    <>
      <AppBar title="History" onHome={() => navigate('/')} />
      <ScreenContent>
        <h1 className="headline">
          Work done.
          {' '}
          <span>On record.</span>
        </h1>
        <label className="measure block mb-4">
          Filter by exercise
          <select className="select w-full mt-2" value={exercise} onChange={e => setExercise(e.target.value)}>
            <option value="">All sessions</option>
            {exercises.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </label>
        {exercise && <Link className="btn btn-outline mb-5 w-full bg-base-100" to={`/progress/${exercise}`} state={{ from: '/history' }}>Chart and records →</Link>}
        <section className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">{exercise ? 'Exercise progress' : 'Sessions'}</div>
          {sessions.slice(0, shown).map(w => (
            <Link key={w.id} className="block border-b border-dashed border-base-300 p-4 last:border-b-0" to={`/history/${w.id}`}>
              <span className="measure">{dateLabel(w.startedAt)}</span>
              <h2 className="text-xl font-bold">{w.moves.map(m => m.exercise.name).join(' · ')}</h2>
              <p>{[`${setCount(w)} ${setCount(w) === 1 ? 'set' : 'sets'}`, ...sessionTotals(w)].join(' · ')}</p>
              {exercise && w.moves.filter(m => m.exercise.id === exercise).flatMap(m => m.sets.map(s => <p key={s.id}>{displaySet(s.actual, m.exercise)}</p>))}
            </Link>
          ))}
          {sessions.length > shown && <button type="button" className="btn btn-ghost min-h-14 w-full" onClick={() => setShown(n => n + PAGE)}>{`Show ${Math.min(PAGE, sessions.length - shown)} older`}</button>}
          {!library.history.length && <p className="p-4">Your finished workouts will appear here.</p>}
        </section>
      </ScreenContent>
    </>
  )
}
export function HistoryDetailPage() {
  const { id } = useParams()
  const { library, commit, saving, stale } = useWorkout()
  const workout = library.history.find(w => w.id === id)
  const navigate = useNavigate()
  const { state, pathname } = useLocation()
  const { from, finished = false } = (state ?? {}) as { from?: string, finished?: boolean }
  const [note, setNote] = useState(workout?.note ?? '')
  const [name, setName] = useState('')
  const [remove, setRemove] = useState(false)
  const [saved, setSaved] = useState(false)
  if (!workout)
    return <Navigate to="/history" replace />
  const comparison = workout.moves.map(move => ({ name: move.exercise.name, delta: previousLoadChange(library, workout, move.exercise.id) })).find(c => c.delta !== null)
  const ended = library.programmes.find(p => p.id === workout.scheduled?.programmeId && isFinished(p) && workout.scheduled.cycle === p.cycle - 1)
  const edited = note !== workout.note
  const minutes = Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 60000)
  return (
    <>
      <AppBar title={dateLabel(workout.startedAt)} onHome={() => navigate('/')} onBack={() => navigate(from ?? '/history')} />
      <ScreenContent>
        <h1 className="headline">
          {finished ? 'Workout done.' : 'As you did it.'}
          {' '}
          <span>
            {`${setCount(workout)} ${setCount(workout) === 1 ? 'set' : 'sets'} in ${minutes} min.`}
          </span>
        </h1>
        {ended && (
          <Link className="drawing-frame mb-5 block border border-base-300 bg-accent p-4" to={`/programmes/${ended.id}/round-up`}>
            <span className="measure block">Programme finished</span>
            <strong className="text-xl">{`See your ${ended.name} round-up →`}</strong>
          </Link>
        )}
        <SessionRecords workout={workout} />
        <section className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">
            <span>Session</span>
            <span>As built</span>
          </div>
          <div className="p-4">
            <div className="relative h-6 border bg-base-200" aria-label="Logged set timeline">
              {workout.moves.flatMap(m => m.sets.map(s => <span key={s.id} className="absolute inset-y-0 w-1 bg-neutral" style={{ left: `${Math.min(99, Math.max(0, (s.loggedAt - workout.startedAt) / Math.max(1, workout.endedAt! - workout.startedAt) * 100))}%` }} />))}
            </div>
            <div className="ruler" />
            <div className="measure flex justify-between mt-2">
              <span>{timeLabel(workout.startedAt)}</span>
              <span>
                {minutes}
                {' '}
                min
              </span>
              <span>{timeLabel(workout.endedAt!)}</span>
            </div>
          </div>
          {workout.moves.map(m => (
            <div key={m.id} className={`border-t border-dashed border-base-300 ${m.group ? 'superset' : ''}`}>
              {m.group && <p className="measure px-4 pt-3 -mb-3">{groupLabel(workout.moves, m)}</p>}
              <h2 className="p-4 text-xl font-bold">{m.exercise.name}</h2>
              <SetRows move={m} editable workoutId={workout.id} />
              <div className="p-4 flex items-center justify-between">
                <span className="measure">
                  {[m.skipped && `${m.skipped} skipped`, m.targetSets > m.sets.length + m.skipped && `${m.targetSets - m.sets.length - m.skipped} not done`].filter(Boolean).join(' · ')}
                </span>
                <Link className="btn btn-outline" to={`/history/${workout.id}/add/${m.id}`} state={{ from: pathname, back: state }}>Add set</Link>
              </div>
            </div>
          ))}
          <SessionTotals workout={workout} />
        </section>
        {comparison && (
          <div className="drawing-frame border border-base-300 bg-accent p-4 mt-5">
            <p className="measure">
              {comparison.name}
              {' '}
              · peak load
            </p>
            <p className="text-xl font-bold">{comparison.delta === 0 ? 'Same as last time' : `${comparison.delta! > 0 ? 'Up' : 'Down'} ${Math.abs(comparison.delta!)} kg against last time`}</p>
          </div>
        )}
        <div className="grid gap-3 mt-5">
          <label>
            Session note
            <textarea className="textarea w-full" value={note} maxLength={4000} onChange={e => setNote(e.target.value)} />
          </label>
          <label>
            Save as workout
            <input
              className="input w-full"
              value={name}
              maxLength={120}
              placeholder="Push day"
              onChange={(e) => {
                setName(e.target.value)
                setSaved(false)
              }}
            />
          </label>
          <button type="button" className="btn btn-outline" disabled={saving || stale || !name.trim() || saved} onClick={async () => setSaved(await commit({ kind: 'save-template', workoutId: workout.id, name }, library.revision))}>{saved ? 'Workout saved' : 'Save workout'}</button>
          <button type="button" className="btn btn-outline text-error" onClick={() => setRemove(true)}>Delete session</button>
        </div>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          {finished || edited
            ? (
                <button
                  type="button"
                  className="btn btn-primary drawing-frame w-full"
                  disabled={saving}
                  onClick={async () => {
                    // An edited note is saved on the way out. If that fails, stay here with the text intact.
                    if ((!edited || await commit({ kind: 'note', workoutId: workout.id, note }, library.revision)) && finished)
                      navigate('/')
                  }}
                >
                  {finished ? edited ? 'Save note and finish →' : 'Finish →' : 'Save note'}
                </button>
              )
            : library.active
              ? <Link className="btn btn-primary drawing-frame w-full" to="/workout">Resume workout →</Link>
              : (
                  <button
                    type="button"
                    className="btn btn-primary drawing-frame w-full"
                    disabled={saving || stale}
                    onClick={async () => {
                      if (await commit({ kind: 'repeat-session', workoutId: workout.id }, library.revision))
                        navigate('/workout')
                    }}
                  >
                    Do this workout again →
                  </button>
                )}
        </div>
      </ScreenFooter>
      <ConfirmDialog
        open={remove}
        title="Delete recorded workout?"
        body="This permanently removes the session and its sets from this device."
        confirmLabel="Delete"
        onCancel={() => setRemove(false)}
        onConfirm={async () => {
          if (await commit({ kind: 'delete-history', workoutId: workout.id }, library.revision))
            navigate('/history')
          setRemove(false)
        }}
      />
    </>
  )
}
