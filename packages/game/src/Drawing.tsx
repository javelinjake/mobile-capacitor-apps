import type { PointerEvent } from 'react'
import type { DrawnStroke } from './drawing-path'
import { useRef, useState } from 'react'
import { strokePath, toGridPoint } from './drawing-path'

function Strokes({ strokes }: { strokes: readonly DrawnStroke[] }) {
  return (
    <>
      {strokes.map((stroke, index) => (
        // eslint-disable-next-line react/no-array-index-key -- strokes are only ever added to or removed from the end
        <path key={index} d={strokePath(stroke.points, stroke.width)} fill={stroke.color} />
      ))}
    </>
  )
}

/** A finished drawing, scaled to its box. `label` describes it for a screen reader. */
export function DrawingView({ strokes, width, height, label, className = '' }: {
  strokes: readonly DrawnStroke[]
  /** The grid the strokes were drawn on. */
  width: number
  height: number
  label: string
  className?: string
}) {
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} className={`block h-auto w-full ${className}`}>
      <Strokes strokes={strokes} />
    </svg>
  )
}

/**
 * A pad to draw on with a finger, pen or mouse. `base` is what is already there and cannot be changed (the drawing so
 * far); `strokes` are this person's own, owned by the parent, which gets each finished stroke through `onChange`.
 * Undo is the parent dropping the last one. Presentational otherwise: it holds only the stroke in progress.
 */
export function DrawingPad({ base = [], strokes, onChange, color, penWidth, width, height, label, disabled = false, className = '' }: {
  base?: readonly DrawnStroke[]
  strokes: readonly DrawnStroke[]
  onChange: (strokes: DrawnStroke[]) => void
  color: string
  penWidth: number
  width: number
  height: number
  label: string
  disabled?: boolean
  className?: string
}) {
  const [live, setLive] = useState<DrawnStroke | null>(null)
  const pointer = useRef<number | null>(null)

  const pointOf = (event: PointerEvent<SVGSVGElement>) =>
    toGridPoint({ x: event.clientX, y: event.clientY }, event.currentTarget.getBoundingClientRect(), { width, height })

  const finish = () => {
    pointer.current = null
    if (live)
      onChange([...strokes, live])
    setLive(null)
  }

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${height}`}
      className={`block h-auto w-full touch-none select-none ${disabled ? '' : 'cursor-crosshair'} ${className}`}
      onPointerDown={(event) => {
        if (disabled || pointer.current !== null)
          return
        pointer.current = event.pointerId
        event.currentTarget.setPointerCapture?.(event.pointerId)
        setLive({ points: [pointOf(event)], color, width: penWidth })
      }}
      onPointerMove={(event) => {
        if (pointer.current !== event.pointerId)
          return
        const point = pointOf(event)
        setLive(current => current ? { ...current, points: [...current.points, point] } : current)
      }}
      onPointerUp={event => pointer.current === event.pointerId && finish()}
      onPointerCancel={event => pointer.current === event.pointerId && finish()}
    >
      <Strokes strokes={base} />
      <Strokes strokes={strokes} />
      {live ? <path d={strokePath(live.points, live.width)} fill={live.color} /> : null}
    </svg>
  )
}
