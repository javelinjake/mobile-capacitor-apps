import type { Suggestion } from '@/lib/workout/engine'
import type { Effort, ExerciseOccurrence, SetValues } from '@/lib/workout/model'
import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useId, useRef, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { HowTo } from '@/components/GuideSheet'
import { RepsField, TimeField } from '@/features/workout/AmountField'
import { BarDrawing } from '@/features/workout/BarDrawing'
import { LoadField } from '@/features/workout/LoadField'
import { SaveError } from '@/features/workout/SaveError'
import { SetClock } from '@/features/workout/SetClock'
import { WarmUp } from '@/features/workout/WarmUp'
import { isLoaded, isTimed, measureLabel, takesAddedWeight } from '@/lib/workout/measures'
import { supersetNote } from '@/lib/workout/rounds'
import { displaySet, gramsText, parseLoad, parseReps, parseSet, parseTime, timeFields } from '@/lib/workout/set-values'
import { readTimer } from '@/lib/workout/timer'
import { wantsWarmup } from '@/lib/workout/warmups'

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
  const { saving, stale, library, workout, commit, latest } = useWorkout()
  const formId = useId()
  const amountRef = useRef<HTMLInputElement>(null)
  const kgRef = useRef<HTMLInputElement>(null)
  const { exercise } = move
  const timed = isTimed(exercise)
  const weighed = isLoaded(exercise) || takesAddedWeight(exercise)
  // The clock belongs to the open set of the workout under way, never to a correction.
  const timer = !editing && timed && move.pendingSetId && workout?.timer?.setId === move.pendingSetId ? workout.timer : null
  const running = timer !== null && timer.stoppedAt === null
  const [reps, setReps] = useState(String(initial?.reps ?? 8))
  const [time, setTime] = useState(() => timeFields(timer?.stoppedAt ? readTimer(timer, timer.stoppedAt).elapsed : initial?.seconds ?? null))
  const [kg, setKg] = useState(() => initial?.loadGrams == null ? '' : gramsText(initial.loadGrams))
  const [effort, setEffort] = useState<Effort | null>(initialEffort)
  const [attempted, setAttempted] = useState(false)
  const load = parseLoad(kg)
  const amountInvalid = timed ? parseTime(time.minutes, time.seconds) === null : parseReps(reps) === null
  const kgInvalid = weighed && load === null && (isLoaded(exercise) || kg.trim() !== '')
  const actual = parseSet({ reps, ...time, kg }, exercise)
  const label = editing ? 'Save changes' : `Log set ${number}`
  const busy = saving || stale
  const superset = workout && supersetNote(workout, move)
  const target = move.target?.seconds ?? initial?.seconds ?? null

  function reveal(input: HTMLInputElement | null) {
    input?.focus()
    input?.scrollIntoView?.({ block: 'center' })
  }

  async function stopClock() {
    if (!await commit({ kind: 'timer-stop' }, library.revision))
      return
    const stopped = latest().workout?.timer
    if (stopped?.stoppedAt)
      setTime(timeFields(readTimer(stopped, stopped.stoppedAt).elapsed))
  }

  return (
    <>
      <ScreenContent>
        <div className="headline-row">
          <h2 className="headline">
            {exercise.name}
            .
            {' '}
            <span>{editing ? `Edit set ${number}.` : `Set ${number}.`}</span>
          </h2>
          <HowTo exercise={exercise} />
        </div>
        <form
          id={formId}
          noValidate
          className="drawing-frame border border-base-300 bg-base-100"
          onSubmit={(event) => {
            event.preventDefault()
            if (running)
              return
            setAttempted(true)
            if (amountInvalid)
              reveal(amountRef.current)
            else if (kgInvalid)
              reveal(kgRef.current)
            else if (actual && !busy)
              void onSave(actual, effort)
          }}
        >
          <div className="title-strip measure">
            <span>{editing ? 'Correction' : 'This set'}</span>
            <span>{move.target && !editing ? `Target ${displaySet(move.target, exercise)}` : measureLabel[exercise.measure]}</span>
          </div>
          {superset && !editing && (
            <div className="superset-note">
              <p className="measure">{superset.label}</p>
              <p className="text-sm">
                {superset.logged && <strong role="status">{`${superset.logged} `}</strong>}
                {superset.then}
              </p>
            </div>
          )}
          {suggestion && !editing && (
            <p className="border-b border-dashed border-base-300 bg-accent/40 px-4 py-2 text-sm" data-testid="suggestion">
              <span className="measure block">{`Suggested · ${displaySet(suggestion.values, exercise)}`}</span>
              {suggestion.reason}
            </p>
          )}
          {workout && !editing && wantsWarmup(workout, move) && <WarmUp move={move} load={load} />}
          {timed && !editing && move.pendingSetId && (
            <SetClock timer={timer} exercise={exercise} disabled={busy} onStart={() => void commit({ kind: 'timer-start', setId: move.pendingSetId!, targetSeconds: target }, library.revision)} />
          )}
          <fieldset disabled={busy || running} className="min-w-0">
            {timed
              ? <TimeField id={`${formId}-time`} value={time} onChange={setTime} exercise={exercise} invalid={attempted && amountInvalid} inputRef={amountRef} />
              : <RepsField id={`${formId}-reps`} value={reps} onChange={setReps} invalid={attempted && amountInvalid} inputRef={amountRef} />}
            {weighed && <LoadField id={`${formId}-kg`} value={kg} onChange={setKg} exercise={exercise} settings={library.settings} invalid={attempted && kgInvalid} inputRef={kgRef} />}
            <div className="border-b border-dashed border-base-300 p-4 last:border-b-0" role="group" aria-labelledby={`${formId}-effort`}>
              <span id={`${formId}-effort`} className="measure block">How did it feel? Optional</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(Object.keys(EFFORT_LABEL) as Effort[]).map(value => (
                  <button key={value} type="button" className={`btn min-h-11 px-0 text-sm whitespace-nowrap ${effort === value ? 'btn-neutral' : 'btn-outline'}`} aria-pressed={effort === value} onClick={() => setEffort(effort === value ? null : value)}>{EFFORT_LABEL[value]}</button>
                ))}
              </div>
            </div>
            {/* The drawing goes after the numbers, so typing a load never moves the field being typed in. */}
            {exercise.equipment === 'barbell' && isLoaded(exercise) && (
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
          {running
            ? <button key="stop" type="button" className="btn btn-primary drawing-frame w-full" disabled={busy} onClick={() => void stopClock()}>Stop timer</button>
            : (
                <button key="log" form={formId} type="submit" className="btn btn-primary drawing-frame w-full" disabled={busy}>
                  {saving ? 'Saving…' : label}
                  <span aria-hidden="true">→</span>
                </button>
              )}
        </div>
      </ScreenFooter>
    </>
  )
}
