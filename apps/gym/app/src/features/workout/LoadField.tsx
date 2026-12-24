import type { RefObject } from 'react'
import type { TrainingSettings } from '@/lib/workout/library'
import type { ExerciseRef } from '@/lib/workout/measures'
import { lightest, stepDown, stepUp } from '@/lib/workout/loads'
import { isLoaded, loadLabel } from '@/lib/workout/measures'
import { gramsText, parseLoad } from '@/lib/workout/set-values'

/** The weight, or the extra hung from a belt. Steps along the loads this person can make. */
export function LoadField({ id, value, onChange, exercise, settings, invalid, inputRef }: {
  id: string
  value: string
  onChange: (next: string) => void
  exercise: ExerciseRef
  settings: TrainingSettings
  invalid: boolean
  inputRef: RefObject<HTMLInputElement | null>
}) {
  const loaded = isLoaded(exercise)
  const load = parseLoad(value)
  const unreadable = value.trim() !== '' && load === null

  // The steppers read only this field: a half-typed reps value must never reset the weight.
  function step(direction: 1 | -1) {
    if (value.trim() === '') {
      const start = lightest(exercise.equipment, settings)
      if (start !== null && (loaded || direction > 0))
        onChange(gramsText(start))
      return
    }
    if (load === null)
      return
    const down = stepDown(load, exercise.equipment, settings)
    // Below the lightest belt weight is no extra weight at all.
    if (!loaded && direction < 0 && down >= load)
      onChange('')
    else
      onChange(gramsText(direction > 0 ? stepUp(load, exercise.equipment, settings) : Math.max(0, down)))
  }

  return (
    <div className="border-b border-dashed border-base-300 p-4">
      <label className="measure block" htmlFor={id}>{loadLabel(exercise)}</label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input ref={inputRef} id={id} inputMode="decimal" type="text" placeholder={loaded ? 'Enter weight' : 'None'} value={value} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} className="input h-14 min-w-[6rem] flex-1 text-2xl font-bold tabular-nums placeholder:text-sm placeholder:font-normal" onChange={event => onChange(event.target.value)} />
        <span className="text-xl font-bold">kg</span>
        <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11" aria-label="Decrease load" disabled={unreadable || (!loaded && value.trim() === '')} onClick={() => step(-1)}>−</button>
        <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11" aria-label="Increase load" disabled={unreadable} onClick={() => step(1)}>+</button>
      </div>
      {invalid && <p id={`${id}-error`} className="mt-2 text-sm font-semibold text-error">{loaded ? 'Enter a load in kg, up to three decimal places.' : 'Enter the extra weight in kg, or leave it empty.'}</p>}
    </div>
  )
}
