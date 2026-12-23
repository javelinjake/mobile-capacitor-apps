import type { ExerciseOccurrence } from '@/lib/workout/model'
import { useId, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { TimeInputs } from '@/components/TimeInputs'
import { isLoaded, isTimed, takesAddedWeight } from '@/lib/workout/measures'
import { gramsText, parseSet, timeFields } from '@/lib/workout/set-values'

/** What to aim for: sets, reps or time, and a weight where there can be one. An empty weight means "decide on the day". */
export function TargetEditor({ move }: { move: ExerciseOccurrence }) {
  const { library, commit, saving, stale } = useWorkout()
  const id = useId()
  const { exercise, target } = move
  const [count, setCount] = useState(String(move.targetSets))
  const [reps, setReps] = useState(String(target?.reps ?? 8))
  const [time, setTime] = useState(() => timeFields(target?.seconds ?? (exercise.equipment === 'cardio' ? 600 : 30)))
  const [kg, setKg] = useState(() => target?.loadGrams == null ? '' : gramsText(target.loadGrams))
  const next = parseSet({ reps, ...time, kg }, exercise, { optionalLoad: true })
  const validCount = /^\d+$/.test(count) && Number(count) >= 1 && Number(count) <= 99
  return (
    <details className="mt-2">
      <summary className="btn btn-ghost">Targets</summary>
      <div className="mt-2 grid gap-2">
        <label>
          Sets
          <input className="input w-full" type="number" min={1} max={99} value={count} onChange={e => setCount(e.target.value)} />
        </label>
        {isTimed(exercise)
          ? <TimeInputs id={`${id}-time`} legend="Target time" value={time} onChange={setTime} />
          : (
              <label>
                Reps
                <input className="input w-full" inputMode="numeric" value={reps} onChange={e => setReps(e.target.value)} />
              </label>
            )}
        {(isLoaded(exercise) || takesAddedWeight(exercise)) && (
          <label>
            {isLoaded(exercise) ? 'Target kg (optional)' : 'Added kg (optional)'}
            <input className="input w-full" inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} />
          </label>
        )}
        <button type="button" className="btn btn-outline" disabled={saving || stale || !validCount || !next} onClick={() => void commit({ kind: 'target', moveId: move.id, targetSets: Number(count), target: next }, library.revision)}>Save targets</button>
      </div>
    </details>
  )
}
