import type { RefObject } from 'react'

export interface TimeText { minutes: string, seconds: string }

/** A length of time as two number fields, because a phone's number pad has no colon. "90" seconds is fine. */
export function TimeInputs({ id, value, onChange, legend = 'Time', invalid = false, errorId, firstRef, inputClassName = '' }: {
  id: string
  value: TimeText
  onChange: (next: TimeText) => void
  legend?: string
  invalid?: boolean
  errorId?: string
  firstRef?: RefObject<HTMLInputElement | null>
  inputClassName?: string
}) {
  return (
    <div role="group" aria-label={legend} className="grid min-w-0 flex-1 grid-cols-2 gap-2">
      {(['minutes', 'seconds'] as const).map(part => (
        <label key={part} className="measure min-w-0" htmlFor={`${id}-${part}`}>
          {part === 'minutes' ? 'Minutes' : 'Seconds'}
          <input
            ref={part === 'seconds' ? firstRef : undefined}
            id={`${id}-${part}`}
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={value[part]}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            className={`input mt-1 w-full tabular-nums ${inputClassName}`}
            onChange={event => onChange({ ...value, [part]: event.target.value })}
          />
        </label>
      ))}
    </div>
  )
}
