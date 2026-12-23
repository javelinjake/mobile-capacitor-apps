import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { TargetEditor } from '@/features/workout/TargetEditor'
import { activeMove, setCount } from '@/lib/workout/model'

export function PlanPage() {
  const { workout, library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const [remove, setRemove] = useState<string | null>(null)
  if (!workout)
    return <Navigate to="/" replace />
  const current = activeMove(workout)
  const busy = saving || stale
  return (
    <>
      <AppBar title="Session plan" onHome={() => navigate('/')} onBack={() => navigate('/workout')} />
      <ScreenContent>
        <h1 className="headline">
          Your plan.
          {' '}
          <span>Make it work for you.</span>
        </h1>
        <section className="drawing-frame border border-base-300 bg-base-100">
          <div className="title-strip measure">
            <span>Moves</span>
            <span>{workout.moves.length}</span>
          </div>
          {workout.moves.map((move, i) => (
            <div key={move.id} className="p-4 border-b border-dashed border-base-300">
              <div className="measure">
                {move.id === current.id ? 'Current · ' : move.done ? 'Done · ' : ''}
                {`${move.sets.length} logged${move.skipped ? ` · ${move.skipped} skipped` : ''} · ${move.targetSets} planned`}
              </div>
              <h2 className="text-xl font-bold">{move.exercise.name}</h2>
              <div className="flex flex-wrap gap-2 mt-3">
                <button type="button" className="btn btn-outline" aria-label={`Move ${move.exercise.name} up`} disabled={busy || i === 0} onClick={() => void commit({ kind: 'reorder', moveId: move.id, delta: -1 }, library.revision)}>↑</button>
                <button type="button" className="btn btn-outline" aria-label={`Move ${move.exercise.name} down`} disabled={busy || i === workout.moves.length - 1} onClick={() => void commit({ kind: 'reorder', moveId: move.id, delta: 1 }, library.revision)}>↓</button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={busy}
                  onClick={async () => {
                    if (await commit({ kind: 'activate', moveId: move.id }, library.revision))
                      navigate('/workout')
                  }}
                >
                  Start
                </button>
                <Link className="btn btn-outline" to={`/exercises?replace=${move.id}`}>Replace</Link>
                {!move.sets.length && !move.skipped && workout.moves.length > 1 && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setRemove(move.id)}>Remove</button>}
                {move.pendingSetId && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void commit({ kind: 'skip', moveId: move.id }, library.revision)}>Skip set</button>}
              </div>
              <TargetEditor move={move} />
            </div>
          ))}
        </section>
        <div className="grid gap-2 mt-5">
          <Link className="btn btn-outline bg-base-100" to="/exercises?queue=1">Add exercise</Link>
          {setCount(workout) ? <Link className="btn btn-outline bg-base-100" to="/finish">Finish workout</Link> : <button type="button" className="btn btn-outline" onClick={() => setRemove('discard')}>Discard empty workout</button>}
        </div>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          <Link className="btn btn-primary drawing-frame w-full" to="/workout">Resume workout →</Link>
        </div>
      </ScreenFooter>
      <ConfirmDialog
        open={remove !== null}
        title="Remove from workout?"
        body="This removes unlogged work only."
        confirmLabel="Remove"
        onCancel={() => setRemove(null)}
        onConfirm={async () => {
          if (remove && await commit(remove === 'discard' ? { kind: 'discard' } : { kind: 'remove', moveId: remove }, library.revision)) {
            if (remove === 'discard')
              navigate('/')
            setRemove(null)
          }
        }}
      />
    </>
  )
}
