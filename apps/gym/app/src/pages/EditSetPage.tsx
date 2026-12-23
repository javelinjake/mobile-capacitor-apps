import { AppBar } from '@ld/mobile-ui'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SetEditor } from '@/features/workout/SetEditor'

export function EditSetPage() {
  const { setId, id, moveId } = useParams()
  const { workout: active, library, commit } = useWorkout()
  const workout = id ? library.history.find(w => w.id === id) : active
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { from?: string, back?: unknown } | null }
  // Back to the screen the correction started from (Finish, the logger, Today), with its totals redrawn.
  const back = state?.from ?? (id ? `/history/${id}` : '/workout')
  const move = workout?.moves.find(entry => moveId ? entry.id === moveId : entry.sets.some(set => set.id === setId))
  const index = move?.sets.findIndex(set => set.id === setId) ?? -1
  const set = move?.sets[index]
  if (!workout || !move || (!set && !moveId))
    return <Navigate to="/" replace />

  return (
    <>
      <AppBar title="Edit logged set" onBack={() => navigate(back, { state: state?.back })} onHome={() => navigate('/')} />
      <SetEditor
        key={set?.id ?? move.id}
        move={move}
        number={set ? index + 1 : move.sets.length + 1}
        initial={set?.actual ?? move.sets.at(-1)?.actual}
        initialEffort={set?.effort ?? null}
        editing={!!set}
        onSave={async (actual, effort) => {
          const saved = await commit(set ? { kind: 'edit', moveId: move.id, setId: set.id, actual, workoutId: id, effort } : { kind: 'append', moveId: move.id, workoutId: workout.id, actual, effort }, library.revision)
          if (saved)
            navigate(back, { replace: true, state: state?.back })
          return saved
        }}
      />
    </>
  )
}
