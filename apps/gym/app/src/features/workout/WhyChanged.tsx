import type { ExerciseOccurrence } from '@/lib/workout/model'
import { useWorkout } from '@/app/workout-context'
import { tookSuggestion } from '@/lib/workout/engine'
import { CHANGE_REASONS, reasonLabel } from '@/lib/workout/model'

/** After a set that did not follow its suggestion. The set is already saved, so ignoring this costs nothing. */
export function WhyChanged({ move }: { move: ExerciseOccurrence }) {
  const { library, commit, saving, stale } = useWorkout()
  const set = move.sets.at(-1)
  if (!set?.suggested || tookSuggestion(set))
    return null
  return (
    <div className="border-t border-dashed border-base-300 p-4" role="group" aria-label="Why the change? Optional">
      <p className="measure">Why the change? Optional</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {CHANGE_REASONS.map(reason => (
          <button key={reason} type="button" className={`btn min-h-11 ${set.reason === reason ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={set.reason === reason} disabled={saving || stale} onClick={() => void commit({ kind: 'reason', moveId: move.id, setId: set.id, reason: set.reason === reason ? null : reason }, library.revision)}>{reasonLabel[reason]}</button>
        ))}
      </div>
    </div>
  )
}
