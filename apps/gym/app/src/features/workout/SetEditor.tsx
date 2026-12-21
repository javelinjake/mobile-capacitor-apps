import type { Suggestion } from '@/lib/workout/engine'
import type { Effort, ExerciseOccurrence, SetValues } from '@/lib/workout/model'
import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useId, useRef, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { BarDrawing } from '@/features/workout/BarDrawing'
import { SaveError } from '@/features/workout/SaveError'
import { lightest, stepDown, stepUp } from '@/lib/workout/loads'
import { displaySet, gramsText, parseLoad, parseReps } from '@/lib/workout/set-values'

const REP_TICKS = Array.from({ length: 15 }, (_, index) => index + 1)
const EFFORT_LABEL: Record<Effort, string> = { easy: 'Easy', right: 'Just right', hard: 'Too hard' }

export function SetEditor({ move, initial, initialEffort = null, number, editing = false, suggestion = null, onSave }: {
  move: ExerciseOccurrence
  initial?: SetValues
  initialEffort?: Effort | null
  number: number
  editing?: boolean
  /** The engine's values for this set, already in `initial`, and why. Shown so an override is a conscious choice. */
  suggestion?: Suggestion | null
  onSave: (actual: SetValues, effort: Effort | null) => Promise<boolean>
}) {
  const { saving, stale, library, commit } = useWorkout()
  const formId = useId()
  const repsRef = useRef<HTMLInputElement>(null)
  const kgRef = useRef<HTMLInputElement>(null)
  const [reps, setReps] = useState(String(initial?.reps ?? 8))
  const [kg, setKg] = useState(() => initial?.loadGrams == null ? '' : gramsText(initial.loadGrams))
  const [effort, setEffort] = useState<Effort | null>(initialEffort)
  const [attempted, setAttempted] = useState(false)
  const equipment = move.exercise.equipment
  const bodyweight = equipment === 'bodyweight'
  const count = parseReps(reps)
  const load = bodyweight ? null : parseLoad(kg)
  const repsInvalid = count === null
  const kgInvalid = !bodyweight && load === null
  const actual: SetValues | null = count === null || kgInvalid ? null : { reps: count, loadGrams: load }
  const loadLabel = equipment === 'dumbbells' ? 'Load per hand (kg)' : 'Total load (kg)'
  const label = editing ? 'Save changes' : `Log set ${number}`
  const busy = saving || stale

  function stepReps(delta: number) {
    setReps(String(Math.min(999, Math.max(1, (count ?? 8) + delta))))
  }

  // The load steppers read only the kg field: a half-typed reps value must never reset the weight.
  function stepLoad(direction: 1 | -1) {
    if (kg.trim() === '') {
      const start = lightest(equipment, library.settings)
      if (start !== null)
        setKg(gramsText(start))
      return
    }
    if (load === null)
      return
    setKg(gramsText(direction > 0 ? stepUp(load, equipment, library.settings) : Math.max(0, stepDown(load, equipment, library.settings))))
  }

  function reveal(input: HTMLInputElement | null) {
    input?.focus()
    input?.scrollIntoView?.({ block: 'center' })
  }

  return (
    <>
      <ScreenContent>
        <h2 className="headline">
          {move.exercise.name}
          .
          {' '}
          <span>{editing ? `Edit set ${number}.` : `Set ${number}.`}</span>
        </h2>
        <form
          id={formId}
          noValidate
          className="drawing-frame border border-base-300 bg-base-100"
          onSubmit={(event) => {
            event.preventDefault()
            setAttempted(true)
            if (repsInvalid)
              reveal(repsRef.current)
            else if (kgInvalid)
              reveal(kgRef.current)
            else if (actual && !busy)
              void onSave(actual, effort)
          }}
        >
          <div className="title-strip measure">
            <span>{editing ? 'Correction' : 'This set'}</span>
            <span>{move.target && !editing ? `Target ${displaySet(move.target, equipment)}` : bodyweight ? 'Bodyweight' : 'Actual reps & load'}</span>
          </div>
          {suggestion && !editing && (
            <p className="border-b border-dashed border-base-300 bg-accent/40 px-4 py-2 text-sm" data-testid="suggestion">
              <span className="measure block">{`Suggested · ${displaySet(suggestion.values, equipment)}`}</span>
              {suggestion.reason}
            </p>
          )}
          <fieldset disabled={busy} className="min-w-0">
            <div className="border-b border-dashed border-base-300 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <label htmlFor={`${formId}-reps`} className="measure">Reps</label>
                <input ref={repsRef} id={`${formId}-reps`} inputMode="numeric" type="text" value={reps} aria-invalid={attempted && repsInvalid} aria-describedby={attempted && repsInvalid ? `${formId}-reps-error` : undefined} className="input h-14 w-24 text-right text-4xl font-bold tabular-nums" onChange={event => setReps(event.target.value)} />
              </div>
              <div className="flex items-center gap-3">
                <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11 text-xl" aria-label="Decrease reps" disabled={count !== null && count <= 1} onClick={() => stepReps(-1)}>−</button>
                <div className="rep-ruler" aria-hidden="true">
                  {REP_TICKS.map(tick => <span key={tick} className={count !== null && tick <= count ? 'marked' : ''} />)}
                </div>
                <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11 text-xl" aria-label="Increase reps" disabled={count !== null && count >= 999} onClick={() => stepReps(1)}>+</button>
              </div>
              {attempted && repsInvalid && <p id={`${formId}-reps-error`} className="mt-2 text-sm font-semibold text-error">Enter whole reps from 1 to 999.</p>}
            </div>
            {bodyweight
              ? (
                  <div className="border-b border-dashed border-base-300 p-4">
                    <span className="measure">Load</span>
                    <p className="text-xl font-bold">Bodyweight</p>
                  </div>
                )
              : (
                  <div className="border-b border-dashed border-base-300 p-4">
                    <label className="measure block" htmlFor={`${formId}-kg`}>{loadLabel}</label>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input ref={kgRef} id={`${formId}-kg`} inputMode="decimal" type="text" placeholder="Enter weight" value={kg} aria-invalid={attempted && kgInvalid} aria-describedby={attempted && kgInvalid ? `${formId}-kg-error` : undefined} className="input h-14 min-w-[6rem] flex-1 text-2xl font-bold tabular-nums" onChange={event => setKg(event.target.value)} />
                      <span className="text-xl font-bold">kg</span>
                      <button type="button" className="btn btn-outline btn-square" aria-label="Decrease load" disabled={kg.trim() !== '' && load === null} onClick={() => stepLoad(-1)}>−</button>
                      <button type="button" className="btn btn-outline btn-square" aria-label="Increase load" disabled={kg.trim() !== '' && load === null} onClick={() => stepLoad(1)}>+</button>
                    </div>
                    {attempted && kgInvalid && <p id={`${formId}-kg-error`} className="mt-2 text-sm font-semibold text-error">Enter a load in kg, up to three decimal places.</p>}
                  </div>
                )}
            <div className="border-b border-dashed border-base-300 p-4" role="group" aria-labelledby={`${formId}-effort`}>
              <span id={`${formId}-effort`} className="measure block">How did it feel? Optional</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(Object.keys(EFFORT_LABEL) as Effort[]).map(value => (
                  <button key={value} type="button" className={`btn min-h-11 ${effort === value ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={effort === value} onClick={() => setEffort(effort === value ? null : value)}>{EFFORT_LABEL[value]}</button>
                ))}
              </div>
            </div>
            {/* The drawing goes after the numbers, so typing a load never moves the field being typed in. */}
            {equipment === 'barbell' && (
              <>
                <label className="flex items-center justify-between p-4 measure">
                  Show the bar
                  <input type="checkbox" className="toggle toggle-secondary" checked={library.settings.showBar} onChange={event => void commit({ kind: 'settings', settings: { ...library.settings, showBar: event.target.checked } }, library.revision)} />
                </label>
                {library.settings.showBar && (
                  <label className="flex items-center justify-between px-4 pb-3 measure">
                    Bar weight
                    <select className="select w-28" value={library.settings.bar} onChange={event => void commit({ kind: 'settings', settings: { ...library.settings, bar: Number(event.target.value) } }, library.revision)}>
                      {[...new Set([5000, 10000, 15000, 20000, 25000, library.settings.bar])].sort((a, b) => a - b).map(grams => (
                        <option key={grams} value={grams}>{`${grams / 1000} kg`}</option>
                      ))}
                    </select>
                  </label>
                )}
                {library.settings.showBar && load !== null && <BarDrawing load={load} settings={library.settings} apply={grams => setKg(gramsText(grams))} />}
              </>
            )}
          </fieldset>
        </form>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <div className="w-full">
          <SaveError compact />
          <button form={formId} type="submit" className="btn btn-primary drawing-frame w-full" disabled={busy}>
            {saving ? 'Saving…' : label}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </ScreenFooter>
    </>
  )
}
