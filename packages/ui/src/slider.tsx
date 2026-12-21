import { useId } from 'react'

/**
 * A number chosen by dragging: DaisyUI's `range` with a big thumb, the value read out large above it, the ends
 * written under it, and a step button either side for the last nudge a thumb cannot make. The value is said in words
 * to a screen reader (`format`), not just as a number.
 */
export function Slider({ value, min, max, step = 1, onChange, label, format = String, minLabel, maxLabel, disabled = false, className = '' }: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  /** What is being chosen, such as "Your answer". */
  label: string
  /** The value as it is shown and read out, such as "45 minutes". */
  format?: (value: number) => string
  /** Written under each end. Default: the end's value, formatted. */
  minLabel?: string
  maxLabel?: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  // Steps count from `min`; the last rounding drops float noise such as 0.30000000000000004.
  const clamp = (next: number) => Math.min(max, Math.max(min, Number((min + Math.round((next - min) / step) * step).toFixed(10))))
  const nudge = (by: number) => {
    if (!disabled)
      onChange(clamp(value + by))
  }
  const stepButton = 'ld-box ld-box-press ld-box-focus ld-display flex h-11 w-11 shrink-0 items-center justify-center bg-base-100 text-xl'
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-bold">{label}</label>
        {/* The range already says its value (`aria-valuetext`); announcing this too would say every value twice. */}
        <output htmlFor={id} className="ld-display ld-tabular text-right text-[30px] leading-none" aria-hidden="true">{format(value)}</output>
      </div>
      <div className="flex items-center gap-2.5">
        <button type="button" className={stepButton} aria-label={`Less: ${format(clamp(value - step))}`} aria-disabled={disabled || value <= min || undefined} onClick={() => nudge(-step)}>-</button>
        <input
          id={id}
          type="range"
          className="range range-xl range-primary min-w-0 flex-1 [--range-thumb:var(--color-base-100)]"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={format(value)}
          onChange={event => onChange(clamp(Number(event.target.value)))}
        />
        <button type="button" className={stepButton} aria-label={`More: ${format(clamp(value + step))}`} aria-disabled={disabled || value >= max || undefined} onClick={() => nudge(step)}>+</button>
      </div>
      <div className="flex justify-between px-[54px] text-xs font-semibold" aria-hidden="true">
        <span>{minLabel ?? format(min)}</span>
        <span>{maxLabel ?? format(max)}</span>
      </div>
    </div>
  )
}
