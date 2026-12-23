import type { ExerciseOccurrence } from '@/lib/workout/model'
import { BottomSheet } from '@ld/mobile-ui'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { platePlan } from '@/lib/workout/plates'
import { displaySet, kgNumber } from '@/lib/workout/set-values'
import { warmupList } from '@/lib/workout/warmups'

/** One line above the first heavy barbell set. The steps are in a sheet, so typing a weight never moves the form. */
export function WarmUp({ move, load }: { move: ExerciseOccurrence, load: number | null }) {
  const { library: { settings }, latest, commit, saving, stale } = useWorkout()
  const [open, setOpen] = useState(false)
  const steps = warmupList(move, load, settings)
  const done = steps.filter(s => s.done).length
  const status = !steps.length ? load === null ? 'Enter a weight' : 'Not needed' : done ? `${done} of ${steps.length} done` : `${steps.length} light ${steps.length === 1 ? 'set' : 'sets'}`
  return (
    <div className="border-b border-dashed border-base-300">
      <button type="button" className="flex min-h-12 w-full items-center justify-between gap-3 px-4 disabled:cursor-default" aria-haspopup="dialog" disabled={!steps.length} onClick={() => setOpen(true)}>
        <span className="font-bold">Warm-up</span>
        <span className="measure">
          {status}
          {steps.length > 0 && <span aria-hidden="true"> →</span>}
        </span>
      </button>
      <BottomSheet open={open} title="Warm-up" onClose={() => setOpen(false)}>
        <p className="text-sm">{`A few light sets on the way up${load === null ? '' : ` to ${kgNumber(load)} kg`}. Tick them off if you like. They are kept apart from your sets, records and suggested weights.`}</p>
        <ul className="mt-3 border-t border-dashed border-base-300">
          {steps.map((step) => {
            const { plates } = platePlan(step.loadGrams, settings)
            return (
              <li key={`${step.reps}-${step.loadGrams}`} className="border-b border-dashed border-base-300">
                <label className="flex min-h-14 items-center justify-between gap-3 py-2">
                  <span>
                    <strong className="block text-lg tabular-nums">{displaySet({ reps: step.reps, loadGrams: step.loadGrams }, move.exercise)}</strong>
                    <span className="measure">{plates.length ? `${plates.map(p => p / 1000).join(' + ')} kg each side` : 'Empty bar'}</span>
                  </span>
                  <input
                    type="checkbox"
                    className="checkbox checkbox-lg mr-1 border-neutral"
                    checked={step.done}
                    disabled={saving || stale}
                    onChange={event => void commit({ kind: 'warmup', moveId: move.id, reps: step.reps, loadGrams: step.loadGrams, done: event.target.checked }, latest().library.revision)}
                  />
                </label>
              </li>
            )
          })}
        </ul>
        <p className="measure mt-3 text-warning-content">Draft · awaiting coach review</p>
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setOpen(false)}>Back to the set</button>
      </BottomSheet>
    </div>
  )
}
