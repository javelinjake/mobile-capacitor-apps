import type { ExerciseOccurrence } from '@/lib/workout/model'
import { useWorkout } from '@/app/workout-context'
import { lastActual } from '@/lib/workout/library'
import { isLoaded } from '@/lib/workout/measures'
import { nextSetNumber } from '@/lib/workout/model'
import { platePlan } from '@/lib/workout/plates'

/** The move after this one, with what to put on the bar for it. */
export function NextMove({ move }: { move: ExerciseOccurrence }) {
  const { library: { settings }, library } = useWorkout()
  const load = move.target?.loadGrams ?? lastActual(library, move.exercise.id)?.loadGrams
  const plan = move.exercise.equipment === 'barbell' && isLoaded(move.exercise) && load != null ? platePlan(load, settings) : null
  return (
    <section className="mt-5 drawing-frame border border-base-300 bg-base-100" aria-label="Next move">
      <div className="title-strip measure">Next</div>
      <div className="p-4">
        <h3 className="text-xl font-bold">{move.exercise.name}</h3>
        <p className="measure">{move.sets.length + move.skipped ? `Set ${nextSetNumber(move)} of ${Math.max(move.targetSets, nextSetNumber(move))}` : `${move.targetSets} ${move.targetSets === 1 ? 'set' : 'sets'}`}</p>
        {plan && <p className="mt-2">{plan.exact ? `Use the ${settings.bar / 1000} kg bar${plan.plates.length ? `. Add ${plan.plates.map(p => p / 1000).join(' + ')} kg each side.` : ' without plates.'}` : 'Check available plates for your next load.'}</p>}
      </div>
    </section>
  )
}
