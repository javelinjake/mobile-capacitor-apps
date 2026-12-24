import type { RefObject } from 'react'
import type { TimeText } from '@/components/TimeInputs'
import type { ExerciseRef } from '@/lib/workout/measures'
import { TimeInputs } from '@/components/TimeInputs'
import { amountStep } from '@/lib/workout/engine'
import { MAX_SECONDS } from '@/lib/workout/model'
import { parseReps, parseTime, timeFields, timeText } from '@/lib/workout/set-values'

const REP_TICKS = Array.from({ length: 15 }, (_, index) => index + 1)
const STEP = 'btn btn-outline btn-square min-h-11 min-w-11 text-xl'

export function RepsField({ id, value, onChange, invalid, inputRef }: { id: string, value: string, onChange: (next: string) => void, invalid: boolean, inputRef: RefObject<HTMLInputElement | null> }) {
  const count = parseReps(value)
  const step = (delta: number) => onChange(String(Math.min(999, Math.max(1, (count ?? 8) + delta))))
  return (
    <div className="border-b border-dashed border-base-300 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <label htmlFor={id} className="measure">Reps</label>
        <input ref={inputRef} id={id} inputMode="numeric" type="text" value={value} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} className="input h-14 w-24 text-right text-4xl font-bold tabular-nums" onChange={event => onChange(event.target.value)} />
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className={STEP} aria-label="Decrease reps" disabled={count !== null && count <= 1} onClick={() => step(-1)}>−</button>
        <div className="rep-ruler" aria-hidden="true">
          {REP_TICKS.map(tick => <span key={tick} className={count !== null && tick <= count ? 'marked' : ''} />)}
        </div>
        <button type="button" className={STEP} aria-label="Increase reps" disabled={count !== null && count >= 999} onClick={() => step(1)}>+</button>
      </div>
      {invalid && <p id={`${id}-error`} className="mt-2 text-sm font-semibold text-error">Enter whole reps from 1 to 999.</p>}
    </div>
  )
}

export function TimeField({ id, value, onChange, exercise, invalid, inputRef }: { id: string, value: TimeText, onChange: (next: TimeText) => void, exercise: Pick<ExerciseRef, 'equipment' | 'measure'>, invalid: boolean, inputRef: RefObject<HTMLInputElement | null> }) {
  const total = parseTime(value.minutes, value.seconds)
  const by = amountStep(exercise)
  const step = (direction: 1 | -1) => onChange(timeFields(Math.min(MAX_SECONDS, Math.max(by, (total ?? 0) + direction * by))))
  return (
    <div className="border-b border-dashed border-base-300 p-4">
      <div className="flex items-end gap-2">
        <button type="button" className={STEP} aria-label={`${timeText(by)} less`} disabled={total === null || total <= by} onClick={() => step(-1)}>−</button>
        <TimeInputs id={id} value={value} onChange={onChange} invalid={invalid} errorId={`${id}-error`} firstRef={inputRef} inputClassName="h-14 text-2xl font-bold" />
        <button type="button" className={STEP} aria-label={`${timeText(by)} more`} onClick={() => step(1)}>+</button>
      </div>
      {invalid && <p id={`${id}-error`} className="mt-2 text-sm font-semibold text-error">Enter how long the set lasted, or time it above.</p>}
    </div>
  )
}
