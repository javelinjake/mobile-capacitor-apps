import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { SessionRecords } from '@/features/workout/SessionRecords'
import { SessionTotals } from '@/features/workout/SessionTotals'
import { SetRows } from '@/features/workout/SetRows'
import { groupLabel } from '@/lib/workout/groups'
import { setCount } from '@/lib/workout/model'

export function FinishPage() {
  const { workout, library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  if (!workout || !setCount(workout))
    return <Navigate to="/" replace />
  const sets = setCount(workout)
  return (
    <>
      <AppBar title="Finish workout" onHome={() => navigate('/')} onBack={() => navigate('/workout')} />
      <ScreenContent>
        <h1 className="headline">
          All done?
          {' '}
          <span>
            {`${sets} ${sets === 1 ? 'set' : 'sets'} logged.`}
          </span>
        </h1>
        <SessionRecords workout={workout} />
        <section className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">Session · As built</div>
          {workout.moves.map(move => (
            <div key={move.id} className={move.group ? 'superset' : ''}>
              {move.group && <p className="measure px-4 pt-3 -mb-3">{groupLabel(workout.moves, move)}</p>}
              <h2 className="p-4 text-xl font-bold">{move.exercise.name}</h2>
              <SetRows move={move} editable />
              {move.skipped > 0 && <p className="measure px-4 py-3">{`${move.skipped} skipped`}</p>}
            </div>
          ))}
          <SessionTotals workout={workout} />
        </section>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          <button type="button" className="btn btn-primary drawing-frame w-full" disabled={saving || stale} onClick={() => setConfirm(true)}>Finish →</button>
        </div>
      </ScreenFooter>
      <ConfirmDialog
        open={confirm}
        title="Finish this workout?"
        body="Logged sets will be saved in History. Any remaining targets stay uncompleted."
        confirmLabel="Finish"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          if (await commit({ kind: 'finish' }, library.revision))
            navigate(`/history/${workout.id}`, { replace: true, state: { finished: true } })
          setConfirm(false)
        }}
      />
    </>
  )
}
