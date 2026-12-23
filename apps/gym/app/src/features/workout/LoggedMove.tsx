import type { ExerciseOccurrence, Workout } from '@/lib/workout/model'
import { useWorkout } from '@/app/workout-context'
import { SetRows } from '@/features/workout/SetRows'
import { WhyChanged } from '@/features/workout/WhyChanged'
import { groupLabel } from '@/lib/workout/groups'
import { previousLoadChange } from '@/lib/workout/library'
import { reached } from '@/lib/workout/model'

/** What has been logged for one move, as shown between sets. */
export function LoggedMove({ workout, move }: { workout: Workout, move: ExerciseOccurrence }) {
  const { library } = useWorkout()
  const change = reached(move) || move.done ? previousLoadChange(library, workout, move.exercise.id) : null
  const superset = groupLabel(workout.moves, move)
  return (
    <section className="drawing-frame border border-base-300 bg-base-100 mt-5 first:mt-0" aria-label={move.exercise.name}>
      <div className="title-strip measure completed-strip">
        <h3>{move.exercise.name}</h3>
        <span>{[superset, `${move.sets.length} logged`, move.skipped && `${move.skipped} skipped`, `${move.targetSets} planned`].filter(Boolean).join(' · ')}</span>
      </div>
      <SetRows move={move} editable />
      <WhyChanged move={move} />
      {change !== null && (
        <div className="p-4 border-t border-dashed flex items-center justify-between">
          <span className="measure">Against last time · peak load</span>
          <strong className="text-right">{change === 0 ? 'Same load' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} kg`}</strong>
        </div>
      )}
    </section>
  )
}
