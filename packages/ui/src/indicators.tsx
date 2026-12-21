import type { ReactNode } from 'react'

export type PipState = 'done' | 'current' | 'todo' | 'off' | 'error'

const PIP_TONES: Record<PipState, string> = {
  done: 'bg-primary',
  current: 'bg-base-content',
  todo: 'bg-base-300',
  off: 'bg-base-300 opacity-40',
  error: 'bg-error',
}

/**
 * Progress through a few steps as a row of pips (question 2 of 5, 2 of 4 played). One image to assistive tech:
 * `label` says it in words ("Question 2 of 5").
 *
 * `collapseAfter`: past this many steps a row of pips gets too wide (a league of twenty), so it shows the count of
 * `done` steps and a thin bar instead ("12/20").
 */
export function StepPips({
  states,
  shape = 'bar',
  label,
  collapseAfter,
  className = '',
}: {
  states: PipState[]
  shape?: 'bar' | 'square'
  label: string
  collapseAfter?: number
  className?: string
}) {
  if (collapseAfter !== undefined && states.length > collapseAfter) {
    const done = states.filter(state => state === 'done').length
    return (
      <div role="img" aria-label={label} className={`flex shrink-0 flex-col items-end gap-1 ${className}`}>
        <span className="ld-label ld-tabular text-sm" aria-hidden="true">{`${done}/${states.length}`}</span>
        <span className="block h-1.5 w-16 bg-base-300" aria-hidden="true">
          <span className={`block h-full ${PIP_TONES.done}`} style={{ width: `${(done / states.length) * 100}%` }} />
        </span>
      </div>
    )
  }
  return (
    <div role="img" aria-label={label} className={`flex shrink-0 gap-1 ${className}`}>
      {states.map((state, index) => (
        <span
          // Pips have no identity beyond their position.
          key={index}
          data-state={state}
          className={`${shape === 'bar' ? 'h-2 w-5.5' : 'size-3'} ${PIP_TONES[state]}`}
        />
      ))}
    </div>
  )
}

const METER_TONES = {
  primary: 'bg-primary',
  error: 'bg-error',
  neutral: 'bg-base-content',
} as const

/** A labelled bar for a value in a range: topic strength, accuracy. `valueText` is what is shown and read out. */
export function Meter({
  label,
  valueText,
  value,
  max,
  tone = 'primary',
  className = '',
}: {
  label: string
  valueText?: string
  value: number
  max: number
  tone?: keyof typeof METER_TONES
  className?: string
}) {
  const clamped = Math.max(0, Math.min(max, value))
  const percent = max > 0 ? (clamped / max) * 100 : 0
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={valueText}
      className={`flex flex-col gap-1 ${className}`}
    >
      <div className="flex items-baseline justify-between gap-3" aria-hidden="true">
        <span className="ld-label text-sm">{label}</span>
        {valueText ? <span className="ld-label ld-tabular text-sm text-base-content/70">{valueText}</span> : null}
      </div>
      <div className="h-2 bg-base-300" aria-hidden="true">
        <div className={`h-full ${METER_TONES[tone]}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

/** One number with its label, for a profile or report grid. */
export function StatTile({ label, value, className = '' }: { label: string, value: ReactNode, className?: string }) {
  return (
    <div className={`flex flex-col gap-1 rounded-box bg-base-200 p-3 ${className}`}>
      <span className="ld-label text-xs text-base-content/70">{label}</span>
      <span className="ld-display ld-tabular text-3xl">{value}</span>
    </div>
  )
}
