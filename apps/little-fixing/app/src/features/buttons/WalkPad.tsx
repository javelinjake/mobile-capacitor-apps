import type { Direction, Tile } from '@ld/little-fixing-core'
import type { Thumb } from './use-thumb'
import type { Walk } from '@/lib/prefs'
import { aim } from '@ld/little-fixing-core'
import { useEffect, useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { useThumb } from './use-thumb'

export type Hold = (who: string, direction: Direction | null) => void

const ME = 'pad'
/** How far the knob can travel, in points. */
const KNOB_TRAVEL = 44

const KEYS: { direction: Direction, name: string, place: string, arrow: string }[] = [
  { direction: 'up', name: 'Walk up', place: 'left-[54px] top-0 rounded-t-xl', arrow: 'rotate-0' },
  { direction: 'left', name: 'Walk left', place: 'left-0 top-[54px] rounded-l-xl', arrow: '-rotate-90' },
  { direction: 'right', name: 'Walk right', place: 'left-[108px] top-[54px] rounded-r-xl', arrow: 'rotate-90' },
  { direction: 'down', name: 'Walk down', place: 'left-[54px] top-[108px] rounded-b-xl', arrow: 'rotate-180' },
]

/** Turns a leaning thumb into a held direction, and lets go when the pad goes away. */
function useWalking(hold: Hold) {
  const [direction, setDirection] = useState<Direction | null>(null)
  const now = useRef<Direction | null>(null)
  useEffect(() => () => hold(ME, null), [hold])

  function onLean(lean: Tile | null) {
    const next = lean ? aim(lean, now.current) : null
    if (next === now.current)
      return
    now.current = next
    setDirection(next)
    hold(ME, next)
  }
  return { direction, onLean }
}

/** The left thumb. Every kind ends up as the same thing: a direction being held. */
export function WalkPad({ walk, hold, isGlass, onTap }: {
  walk: Exclude<Walk, 'tap'>
  hold: Hold
  isGlass: boolean
  /** Sideways the "follows thumb" zone lies over the village, so a still tap on it goes through to this. */
  onTap?: (x: number, y: number) => void
}) {
  if (walk === 'arrows')
    return <Arrows hold={hold} isGlass={isGlass} />
  if (walk === 'joystick')
    return <Joystick hold={hold} isGlass={isGlass} />
  return <Follow hold={hold} isGlass={isGlass} onTap={onTap} />
}

/**
 * Four separate keys. A thumb can slide from one to the next, and from the middle out onto any of them. The corners are not
 * part of the pad, so sideways a tap there still lands on the village.
 */
function Arrows({ hold, isGlass }: { hold: Hold, isGlass: boolean }) {
  const { direction, onLean } = useWalking(hold)
  const { handlers } = useThumb({ from: 'pad', onLean })
  return (
    <div className="pointer-events-none relative size-[162px]" data-hold data-haptics="none" {...handlers}>
      <div data-testid="middle" className="pointer-events-auto absolute top-[54px] left-[54px] size-[54px] touch-none" />
      {KEYS.map(key => (
        <button
          key={key.direction}
          type="button"
          aria-label={key.name}
          data-held={direction === key.direction || undefined}
          className={`lf-key pointer-events-auto absolute flex size-[54px] touch-none items-center justify-center ${key.place} ${isGlass ? 'lf-glass' : 'lf-solid-key'}`}
          onPointerDown={() => haptics.tick()}
          onClick={(event) => {
            // Keys and screen readers click without a pointer: one step.
            if (event.detail === 0) {
              hold('nudge', key.direction)
              hold('nudge', null)
            }
          }}
        >
          <svg viewBox="0 0 12 12" className={`size-6 ${key.arrow}`} aria-hidden="true" shapeRendering="crispEdges">
            <path fill="currentColor" d="M5 3h2v1h1v1h1v1h1v1h1v2H1V7h1V6h1V5h1V4h1z" />
          </svg>
        </button>
      ))}
    </div>
  )
}

function Joystick({ hold, isGlass }: { hold: Hold, isGlass: boolean }) {
  const { onLean } = useWalking(hold)
  const { thumb, handlers } = useThumb({ from: 'pad', onLean })
  return (
    <div className="pointer-events-none relative size-[162px]" data-hold aria-hidden="true" {...handlers}>
      <div data-testid="joystick" className={`pointer-events-auto absolute inset-1.5 touch-none rounded-full ${isGlass ? 'lf-glass' : 'lf-solid-pad'}`} />
      <Knob centre={{ x: 81, y: 81 }} lean={thumb?.lean ?? { x: 0, y: 0 }} isGlass={isGlass} />
    </div>
  )
}

function Follow({ hold, isGlass, onTap }: { hold: Hold, isGlass: boolean, onTap?: (x: number, y: number) => void }) {
  const { onLean } = useWalking(hold)
  // Upright the pad is on the shell, with no village behind it.
  const { thumb, handlers } = useThumb({ from: 'thumb', onLean, onTap: isGlass ? onTap : undefined })
  if (isGlass) {
    return (
      <div data-testid="follow" data-hold className="relative size-full touch-none" aria-hidden="true" {...handlers}>
        {thumb ? <Ring centre={thumb.centre} /> : null}
        {thumb ? <Knob {...thumb} isGlass /> : null}
      </div>
    )
  }
  return (
    <div data-testid="follow" data-hold className="lf-solid-pad relative flex size-[162px] touch-none items-center justify-center rounded-3xl p-3 text-center text-neutral-content" aria-hidden="true" {...handlers}>
      {thumb ? <Knob {...thumb} isGlass={false} /> : 'Thumb down anywhere here'}
    </div>
  )
}

function Ring({ centre }: { centre: Tile }) {
  return <div className="lf-glass pointer-events-none absolute size-[150px] -translate-1/2 rounded-full" style={{ left: centre.x, top: centre.y }} />
}

function Knob({ centre, lean, isGlass }: Thumb & { isGlass: boolean }) {
  const far = Math.max(1, Math.hypot(lean.x, lean.y) / KNOB_TRAVEL)
  return (
    <div
      className={`pointer-events-none absolute size-[66px] -translate-1/2 rounded-full ${isGlass ? 'lf-glass-knob' : 'lf-knob'}`}
      style={{ left: centre.x + lean.x / far, top: centre.y + lean.y / far }}
    />
  )
}
