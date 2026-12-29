import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Picture } from './use-photo-car'
import type { Marks } from '@/lib/photo/marks'
import { useRef, useState } from 'react'

type Handle = 'wheel-0' | 'wheel-1' | 'size-0' | 'size-1' | 'left' | 'right' | 'top'

const LABELS: Record<Handle, string> = {
  'wheel-0': 'Left wheel',
  'wheel-1': 'Right wheel',
  'size-0': 'Size of the left wheel',
  'size-1': 'Size of the right wheel',
  'left': 'Left end of the car',
  'right': 'Right end of the car',
  'top': 'Top of the car',
}

/** How near a finger has to be to take hold of something, in pixels on the screen. */
const REACH = 46

function handlesOf({ frame, wheels }: Marks): Array<{ id: Handle, x: number, y: number }> {
  const middle = (frame.top + frame.bottom) / 2
  return [
    ...wheels.map(({ x, y }, index) => ({ id: `wheel-${index}` as Handle, x, y })),
    ...wheels.map(({ x, y, r }, index) => ({ id: `size-${index}` as Handle, x: x + r * 0.75, y: y + r * 0.75 })),
    { id: 'left', x: frame.left, y: middle },
    { id: 'right', x: frame.right, y: middle },
    { id: 'top', x: (frame.left + frame.right) / 2, y: frame.top },
  ]
}

function moved(marks: Marks, handle: Handle, dx: number, dy: number, picture: Picture): Marks {
  const { frame, wheels } = marks
  const small = picture.width * 0.02
  const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
  if (handle === 'left')
    return { ...marks, frame: { ...frame, left: within(frame.left + dx, 0, frame.right - small * 5) } }
  if (handle === 'right')
    return { ...marks, frame: { ...frame, right: within(frame.right + dx, frame.left + small * 5, picture.width - 1) } }
  if (handle === 'top')
    return { ...marks, frame: { ...frame, top: within(frame.top + dy, 0, frame.bottom - small * 2) } }
  const index = Number(handle.at(-1))
  const next = wheels.map((wheel, at) => {
    if (at !== index)
      return wheel
    return handle.startsWith('size')
      ? { ...wheel, r: within(wheel.r + (dx + dy) * 0.7, small, picture.width * 0.25) }
      : { ...wheel, x: within(wheel.x + dx, 0, picture.width), y: within(wheel.y + dy, 0, picture.height) }
  }) as unknown as Marks['wheels']
  // They must not swap over, and the box always stands on the wheels.
  if (next[1].x - next[0].x < (next[0].r + next[1].r) * 0.8)
    return marks
  return { wheels: next, frame: { ...frame, bottom: Math.min(picture.height - 1, Math.max(...next.map(({ y, r }) => y + r))) } }
}

/**
 * The photo with a ring on each wheel and a box round the car, all to be dragged into place. Wherever a finger lands it
 * takes hold of the nearest of them, and moves it by as much as the finger moves, so it is never hidden underneath.
 */
export function MarkEditor({ picture, marks, onMove, onSettle }: { picture: Picture, marks: Marks, onMove: (marks: Marks) => void, onSettle: () => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<{ pointer: number, handle: Handle, x: number, y: number } | null>(null)
  const [held, setHeld] = useState<Handle | null>(null)
  const [unit, setUnit] = useState(picture.width / 420)

  const locate = (event: ReactPointerEvent) => {
    const matrix = svg.current!.getScreenCTM()!
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    return { x: point.x, y: point.y, unit: 1 / matrix.a }
  }
  const letGo = (event: ReactPointerEvent) => {
    if (drag.current?.pointer !== event.pointerId)
      return
    drag.current = null
    setHeld(null)
    onSettle()
  }
  const nudge = (handle: Handle) => (event: KeyboardEvent) => {
    const step = picture.width * 0.006
    const by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!by)
      return
    event.preventDefault()
    onMove(moved(marks, handle, by[0]!, by[1]!, picture))
  }

  const { frame, wheels } = marks
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${picture.width} ${picture.height}`}
      className="size-full touch-none"
      role="group"
      aria-label="Your photo"
      onPointerDown={(event) => {
        if (drag.current)
          return
        const at = locate(event)
        setUnit(at.unit)
        // The rings' own handles are small and close to the rings, so a ring is only taken by its middle.
        const [nearest] = handlesOf(marks).map(handle => ({ ...handle, far: Math.hypot(handle.x - at.x, handle.y - at.y) })).sort((a, b) => a.far - b.far)
        if (!nearest || nearest.far > REACH * at.unit)
          return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { pointer: event.pointerId, handle: nearest.id, x: at.x, y: at.y }
        setHeld(nearest.id)
      }}
      onPointerMove={(event) => {
        const now = drag.current
        if (now?.pointer !== event.pointerId)
          return
        const at = locate(event)
        onMove(moved(marks, now.handle, at.x - now.x, at.y - now.y, picture))
        drag.current = { ...now, x: at.x, y: at.y }
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <image href={picture.url} width={picture.width} height={picture.height} />
      {/* Everything that is not the car, dimmed. */}
      <path d={`M0 0H${picture.width}V${picture.height}H0ZM${frame.left} ${frame.top}V${frame.bottom}H${frame.right}V${frame.top}Z`} fill="rgb(7 21 42 / 0.55)" />
      <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} fill="none" stroke="#ffd21f" strokeWidth={2.5 * unit} rx={4 * unit} />
      {wheels.map(({ x, y, r }, index) => (
        // The first ring is always the left wheel.
        // eslint-disable-next-line react/no-array-index-key
        <g key={index} fill="none">
          <circle cx={x} cy={y} r={r} stroke="#07152a" strokeWidth={6 * unit} opacity={0.6} />
          <circle cx={x} cy={y} r={r} stroke="#19c6e6" strokeWidth={3.5 * unit} />
          <path d={`M${x - 9 * unit} ${y}h${18 * unit}M${x} ${y - 9 * unit}v${18 * unit}`} stroke="#19c6e6" strokeWidth={3 * unit} />
        </g>
      ))}
      {handlesOf(marks).map(({ id, x, y }) => (
        <circle
          key={id}
          cx={x}
          cy={y}
          r={(id.startsWith('wheel') ? 14 : 10) * unit}
          fill={id.startsWith('wheel') ? 'transparent' : id.startsWith('size') ? '#19c6e6' : '#ffd21f'}
          stroke={held === id ? '#fff' : id.startsWith('wheel') ? 'transparent' : '#07152a'}
          strokeWidth={2.5 * unit}
          tabIndex={0}
          role="button"
          aria-label={`${LABELS[id]}. Move with the arrow keys.`}
          onKeyDown={nudge(id)}
          onKeyUp={event => event.key.startsWith('Arrow') && onSettle()}
        />
      ))}
    </svg>
  )
}
