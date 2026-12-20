import { AppBar } from '@ld/mobile-ui'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SetEditor } from '@/features/workout/SetEditor'

export function EditSetPage() {
  const { setId, id, moveId } = useParams()
  const { workout: active, library, commit } = useWorkout()
  const workout = id ? library.history.find(w => w.id === id) : active
  const navigate = useNavigate()
  const move = workout?.moves.find(entry => moveId ? entry.id === moveId : entry.sets.some(set => set.id === setId))
  const index = move?.sets.findIndex(set => set.id === setId) ?? -1
  const set = move?.sets[index]
  if (!workout || !move || (!set && !moveId))
    return <Navigate to="/" replace />

  return (
    <>
      <AppBar title="Edit logged set" onBack={() => navigate(id ? `/history/${id}` : '/workout')} onHome={() => navigate('/')} />
      <SetEditor
        key={set?.id ?? move.id}
        move={move}
        number={set ? index + 1 : move.sets.length + 1}
        initial={set?.actual ?? move.sets.at(-1)?.actual}
        editing={!!set}
        onSave={async (actual) => {
          const saved = await commit(set ? { kind: 'edit', moveId: move.id, setId: set.id, actual, workoutId: id } : { kind: 'append', moveId: move.id, workoutId: workout.id, actual }, library.revision)
          if (saved)
            navigate(id ? `/history/${id}` : '/', { replace: true })
          return saved
        }}
      />
    </>
  )
}
