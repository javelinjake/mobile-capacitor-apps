import { markerPosition } from './goal-layout'

/** The ball (for a shooter) or a pair of gloves (for a keeper). Drawn in the text colour, so it takes any theme. */
function Marker({ kind }: { kind: 'ball' | 'gloves' }) {
  return kind === 'ball'
    ? (
        <svg viewBox="0 0 32 32" className="h-full w-full" aria-hidden="true">
          <circle cx="16" cy="16" r="13.5" fill="var(--color-base-100)" stroke="currentColor" strokeWidth="3" />
          <path d="m16 9 6 4.5-2.3 7h-7.4l-2.3-7z" fill="currentColor" />
        </svg>
      )
    : (
        <svg viewBox="0 0 32 32" className="h-full w-full" aria-hidden="true">
          <path d="M8 29V16L5 9c-.5-2 2-3 3-1l2 4V5c0-2 3-2 3 0v6V4c0-2.5 3-2.5 3 0v7V6c0-2 3-2 3 0v9l2-3c1-2 3.5-.5 2.5 1.5L23 20v9z" fill="var(--color-base-100)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      )
}

/**
 * The goal as a grid of spots, with the ball or the gloves sitting on the chosen one. The marker slides from spot to
 * spot (not when the person prefers reduced motion), so a change of mind is seen. Spots are buttons when `onPick` is
 * given. `marks` writes a short word on a spot (such as "Saved") and `danger` turns the pitch red for sudden death.
 * Every colour is a DaisyUI token, so any theme works: the pitch is `success` (green), sudden death `error`.
 */
export function GoalView({ rows, columns, labels, picked, marker, onPick, disabled = false, marks = {}, danger = false, label = 'The goal' }: {
  rows: number
  columns: number
  /** One name per spot, for a screen reader and the tooltip ("Top left"). */
  labels: string[]
  picked: number | null
  marker: 'ball' | 'gloves'
  onPick?: (spot: number) => void
  disabled?: boolean
  marks?: Record<number, string>
  danger?: boolean
  label?: string
}) {
  const position = markerPosition(picked, rows, columns)
  const resting = picked === null
  return (
    <div className={`relative border-[3px] border-base-content px-3.5 pb-1 pt-3.5 ${danger ? 'bg-error text-error-content' : 'bg-success'}`} data-danger={danger || undefined}>
      <div className="relative">
        <div
          className="grid gap-1.5 border-[6px] border-b-0 border-base-content bg-base-100/30 p-1.5"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(64px, 1fr))` }}
          role="group"
          aria-label={label}
        >
          {labels.slice(0, rows * columns).map((name, spot) => {
            const mark = marks[spot]
            const look = `flex flex-col items-center justify-start pt-1 text-xs font-bold text-base-content ${picked === spot ? 'border-[3px] border-base-content bg-primary/25' : 'border-2 border-dashed border-base-content'}`
            const inner = (
              <>
                {mark ? <span className="bg-base-100 px-1">{mark}</span> : null}
                <span className="sr-only">{name}</span>
              </>
            )
            return onPick
              ? <button key={name} type="button" aria-pressed={picked === spot} aria-disabled={disabled || undefined} aria-label={name} className={`ld-box-focus ${look}`} onClick={() => !disabled && onPick(spot)}>{inner}</button>
              : <div key={name} className={look}>{inner}</div>
          })}
        </div>
        <span
          className={`pointer-events-none absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 text-base-content transition-[left,top,transform] duration-300 ease-out motion-reduce:transition-none ${resting ? 'scale-90' : 'scale-100'}`}
          style={{ left: `${position.left}%`, top: `${position.top}%` }}
          data-marker={marker}
          data-resting={resting || undefined}
        >
          <Marker kind={marker} />
        </span>
      </div>
      <div className="h-14" aria-hidden="true" />
    </div>
  )
}
