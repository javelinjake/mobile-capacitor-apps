import type { ExerciseOccurrence, SetValues } from '@/lib/workout/model'
import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useId, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { BarDrawing } from '@/features/workout/BarDrawing'
import { SaveError } from '@/features/workout/SaveError'
import { displaySet, parseSet } from '@/lib/workout/set-values'

const REP_TICKS = Array.from({ length: 15 }, (_, index) => index + 1)

export function SetEditor({ move, initial, number, editing = false, onSave }: {
  move: ExerciseOccurrence
  initial?: SetValues
  number: number
  editing?: boolean
  onSave: (actual: SetValues) => Promise<boolean>
}) {
  const { saving, stale, library, commit } = useWorkout()
  const formId = useId()
  const [reps, setReps] = useState(String(initial?.reps ?? 8))
  const [kg, setKg] = useState(initial?.loadGrams == null ? '' : String(initial.loadGrams / 1000))
  const [attempted, setAttempted] = useState(false)
  const actual = parseSet(reps, kg, move.exercise.equipment)
  const count = Number(reps)
  const bodyweight = move.exercise.equipment === 'bodyweight'
  const loadLabel = move.exercise.equipment === 'dumbbells' ? 'Load per hand (kg)' : 'Total load (kg)'
  const label = editing ? 'Save changes' : `Log set ${number}`

  function step(delta: number) {
    setReps(String(Math.min(999, Math.max(1, (Number.isInteger(count) ? count : 8) + delta))))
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
          className="drawing-frame border border-base-300 bg-base-100"
          onSubmit={(event) => {
            event.preventDefault()
            setAttempted(true)
            if (actual && !saving && !stale)
              void onSave(actual)
          }}
        >
          <div className="title-strip measure">
            <span>{editing ? 'Correction' : 'This set'}</span>
            <span>{move.target && !editing ? displaySet(move.target, move.exercise.equipment) : bodyweight ? 'Bodyweight' : 'Actual reps & load'}</span>
          </div>
          <fieldset disabled={saving || stale} className="min-w-0">
            {move.exercise.equipment === 'barbell' && (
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
                        <option key={grams} value={grams}>
                          {grams / 1000}
                          {' '}
                          kg
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {library.settings.showBar && actual?.loadGrams != null && <BarDrawing load={actual.loadGrams} settings={library.settings} apply={grams => setKg(String(grams / 1000))} />}
              </>
            )}
            <div className="border-b border-dashed border-base-300 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <label htmlFor={`${formId}-reps`} className="measure">Reps</label>
                <input id={`${formId}-reps`} inputMode="numeric" type="text" value={reps} className="input h-14 w-24 text-right text-4xl font-bold tabular-nums" onChange={event => setReps(event.target.value)} />
              </div>
              <div className="flex items-center gap-3">
                <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11 text-xl" aria-label="Decrease reps" disabled={count <= 1} onClick={() => step(-1)}>−</button>
                <div className="rep-ruler" aria-hidden="true">
                  {REP_TICKS.map(tick => <span key={tick} className={tick <= count ? 'marked' : ''} />)}
                </div>
                <button type="button" className="btn btn-outline btn-square min-h-11 min-w-11 text-xl" aria-label="Increase reps" disabled={count >= 999} onClick={() => step(1)}>+</button>
              </div>
            </div>
            {bodyweight
              ? (
                  <div className="p-4">
                    <span className="measure">Load</span>
                    <p className="text-xl font-bold">Bodyweight</p>
                  </div>
                )
              : (
                  <div className="p-4">
                    <label className="measure block" htmlFor={`${formId}-kg`}>{loadLabel}</label>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input id={`${formId}-kg`} inputMode="decimal" type="text" placeholder="Enter weight" value={kg} className="input h-14 min-w-[6rem] flex-1 text-2xl font-bold tabular-nums" onChange={event => setKg(event.target.value)} />
                      <span className="text-xl font-bold">kg</span>
                      <button type="button" className="btn btn-outline btn-square" aria-label="Decrease load" onClick={() => setKg(String(Math.max(0, (actual?.loadGrams ?? 0) - 2500) / 1000))}>−</button>
                      <button type="button" className="btn btn-outline btn-square" aria-label="Increase load" onClick={() => setKg(String(((actual?.loadGrams ?? 0) + 2500) / 1000))}>+</button>
                    </div>
                  </div>
                )}
          </fieldset>
        </form>
        {attempted && !actual && (
          <p role="alert" className="mt-4 text-sm font-semibold text-error">
            Enter whole reps from 1 to 999
            {bodyweight ? '.' : ' and a load in kg (up to three decimal places).'}
          </p>
        )}
        <SaveError />
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <button form={formId} type="submit" className="btn btn-primary drawing-frame w-full" disabled={saving || stale}>
          {saving ? 'Saving…' : label}
          <span aria-hidden="true">→</span>
        </button>
      </ScreenFooter>
    </>
  )
}
