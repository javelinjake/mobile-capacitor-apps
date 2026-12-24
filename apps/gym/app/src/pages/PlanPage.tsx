import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { PlanMove } from '@/features/workout/PlanMove'
import { SaveError } from '@/features/workout/SaveError'
import { setCount } from '@/lib/workout/model'

export function PlanPage() {
  const { workout, library, commit } = useWorkout()
  const navigate = useNavigate()
  const [remove, setRemove] = useState<string | null>(null)
  if (!workout)
    return <Navigate to="/" replace />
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
          <ol>
            {workout.moves.map(move => <PlanMove key={move.id} workout={workout} move={move} onRemove={() => setRemove(move.id)} />)}
          </ol>
          {workout.moves.length > 1 && !workout.moves.some(m => m.group) && <p className="p-4 text-sm">Short on time? Under Change, superset a move with the one after it and rest once for both.</p>}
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
