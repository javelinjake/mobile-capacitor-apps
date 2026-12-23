import type { ExerciseOccurrence, Workout } from '@/lib/workout/model'
import { Link, useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { TargetEditor } from '@/features/workout/TargetEditor'
import { blockOf, canJoin, groupLabel } from '@/lib/workout/groups'
import { activeMove } from '@/lib/workout/model'

/** One move of the session plan. Moving and starting stay in view; what changes the move itself is under Change. */
export function PlanMove({ workout, move, onRemove }: { workout: Workout, move: ExerciseOccurrence, onRemove: () => void }) {
  const { library, commit, saving, stale } = useWorkout()
  const navigate = useNavigate()
  const busy = saving || stale
  const { moves } = workout
  const { name } = move.exercise
  const block = blockOf(moves, move)
  const next = canJoin(moves, move)
  const after = block[block.indexOf(move) + 1]
  const superset = groupLabel(moves, move)
  const state = move.id === activeMove(workout).id ? 'Current' : move.done ? 'Done' : null
  const counts = [state, `${move.sets.length} logged`, move.skipped && `${move.skipped} skipped`, `${move.targetSets} planned`].filter(Boolean).join(' · ')

  return (
    <li className={`p-4 border-b border-dashed border-base-300 ${superset ? 'superset' : ''}`}>
      {superset && <p className="measure superset-label">{superset}</p>}
      <p className="measure">{counts}</p>
      <h2 className="text-xl font-bold">{name}</h2>
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className="btn btn-outline btn-square" aria-label={`Move ${name} up`} disabled={busy || move === moves[0]} onClick={() => void commit({ kind: 'reorder', moveId: move.id, delta: -1 }, library.revision)}>↑</button>
        <button type="button" className="btn btn-outline btn-square" aria-label={`Move ${name} down`} disabled={busy || move === moves.at(-1)} onClick={() => void commit({ kind: 'reorder', moveId: move.id, delta: 1 }, library.revision)}>↓</button>
        <button
          type="button"
          className="btn btn-outline"
          aria-label={`Start ${name}`}
          disabled={busy}
          onClick={async () => {
            if (await commit({ kind: 'activate', moveId: move.id }, library.revision))
              navigate('/workout')
          }}
        >
          Start
        </button>
        {move.pendingSetId && <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void commit({ kind: 'skip', moveId: move.id }, library.revision)}>Skip set</button>}
      </div>
      <details className="mt-2">
        <summary className="btn btn-ghost -ml-4" aria-label={`Change ${name}`}>Change</summary>
        <div className="mt-2 grid gap-2">
          {next && !move.done && !next.done && <button type="button" className="btn btn-outline h-auto py-2" disabled={busy} onClick={() => void commit({ kind: 'pair', moveId: move.id }, library.revision)}>{`Superset with ${next.exercise.name}`}</button>}
          {after && <button type="button" className="btn btn-outline h-auto py-2" disabled={busy} onClick={() => void commit({ kind: 'unpair', moveId: move.id }, library.revision)}>{`Split from ${after.exercise.name}`}</button>}
          <div className="grid grid-cols-2 gap-2">
            <Link className="btn btn-outline" aria-label={`Replace ${name}`} to={`/exercises?replace=${move.id}`}>Replace</Link>
            {!move.sets.length && !move.skipped && moves.length > 1 && <button type="button" className="btn btn-outline" aria-label={`Remove ${name}`} disabled={busy} onClick={onRemove}>Remove</button>}
          </div>
          <TargetEditor move={move} />
        </div>
      </details>
    </li>
  )
}
