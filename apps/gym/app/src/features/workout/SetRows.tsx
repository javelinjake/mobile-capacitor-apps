import type { ExerciseOccurrence } from '@/lib/workout/model'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { RecordMark } from '@/components/RecordMark'
import { setCount } from '@/lib/workout/model'
import { brokenRecords, recordLabel } from '@/lib/workout/records'
import { displaySet } from '@/lib/workout/set-values'

export function SetRows({ move, editable = false, workoutId }: { move: ExerciseOccurrence, editable?: boolean, workoutId?: string }) {
  const { library, workout, commit, saving, stale } = useWorkout()
  const [remove, setRemove] = useState<string | null>(null)
  const { pathname, state } = useLocation()
  const warmups = move.warmups.length > 0 && <p className="px-4 py-3 text-sm">{`Warm-up: ${move.warmups.map(w => displaySet({ reps: w.reps, loadGrams: w.loadGrams }, move.exercise)).join(' · ')}`}</p>
  if (!move.sets.length)
    return warmups || null
  const session = workoutId ? library.history.find(w => w.id === workoutId) : workout
  const records = session ? brokenRecords(library.history, session, move.exercise) : []
  return (
    <>
      {warmups}
      <ol aria-label={`${move.exercise.name} logged sets`}>
        {move.sets.map((set, index) => (
          <li key={set.id} className="recorded-row">
            <div className="min-w-0">
              <div className="measure">{`Set ${index + 1} · Logged${set.effort ? ` · ${set.effort === 'right' ? 'Just right' : set.effort === 'easy' ? 'Easy' : 'Too hard'}` : ''}`}</div>
              <div className="text-xl font-bold tabular-nums">{displaySet(set.actual, move.exercise)}</div>
              {records.some(r => r.setId === set.id) && <RecordMark>{`Record: ${records.filter(r => r.setId === set.id).map(r => recordLabel(r.kind, move.exercise).toLowerCase()).join(', ')}`}</RecordMark>}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {editable && <Link className="btn btn-outline bg-base-100" to={workoutId ? `/history/${workoutId}/sets/${set.id}` : `/sets/${set.id}`} state={{ from: pathname, back: state }} aria-label={`Edit set ${index + 1}, ${move.exercise.name}`}>Edit</Link>}
              {workoutId && session && setCount(session) > 1 && <button type="button" className="btn btn-outline" disabled={saving || stale} aria-label={`Delete set ${index + 1}, ${move.exercise.name}`} onClick={() => setRemove(set.id)}>Delete</button>}
            </div>
          </li>
        ))}
      </ol>
      <ConfirmDialog
        open={remove !== null}
        title="Delete recorded set?"
        body="This removes the set permanently and recalculates your training totals."
        confirmLabel="Delete"
        onCancel={() => setRemove(null)}
        onConfirm={async () => {
          if (workoutId && remove && await commit({ kind: 'delete-set', workoutId, moveId: move.id, setId: remove }, library.revision))
            setRemove(null)
        }}
      />
    </>
  )
}
