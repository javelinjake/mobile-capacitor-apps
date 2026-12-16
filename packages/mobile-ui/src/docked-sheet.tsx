import type { ReactNode, PointerEvent as ReactPointerEvent } from 'react'
import { useEffect, useRef, useState } from 'react'

export type DockedSheetHeight = 'half' | 'tall'

/** Share of the space above the tab bar each height takes. */
const HEIGHTS: Record<DockedSheetHeight, string> = { half: '48%', tall: '82%' }
/** How far the handle must be dragged, in pixels, to change height or close. */
const DRAG_PX = 40

/**
 * A panel docked to the bottom of a screen whose top stays in view and live: a game's menus over the game. Not a
 * dialog: no backdrop, nothing above it is blocked, and focus is not trapped. It sits in the positioned block it is
 * drawn in (the space above the tab bar), at half or most of its height.
 *
 * Tapping the handle toggles the height; dragging it up makes the panel tall, down makes it half, or closes it from half. The
 * close button and Escape close it. Focus moves to the panel when it opens, so a screen reader starts at its title.
 */
export function DockedSheet({
  title,
  height,
  onHeightChange,
  onClose,
  children,
  actions,
}: {
  title: string
  height: DockedSheetHeight
  onHeightChange: (height: DockedSheetHeight) => void
  onClose: () => void
  children: ReactNode
  /** Drawn in the title row, before the close button. */
  actions?: ReactNode
}) {
  const panelRef = useRef<HTMLElement>(null)
  const drag = useRef<{ start: number, pointer: number } | null>(null)
  /** A drag ended on the handle: the click that follows it is not a tap. */
  const dragged = useRef(false)
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
  }, [title])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggle = () => onHeightChange(height === 'half' ? 'tall' : 'half')

  const onPointerDown = (event: ReactPointerEvent) => {
    drag.current = { start: event.clientY, pointer: event.pointerId }
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const onPointerMove = (event: ReactPointerEvent) => {
    if (drag.current?.pointer === event.pointerId)
      setOffset(event.clientY - drag.current.start)
  }
  const onPointerUp = (event: ReactPointerEvent) => {
    const moved = drag.current ? event.clientY - drag.current.start : 0
    drag.current = null
    setOffset(0)
    dragged.current = Math.abs(moved) > DRAG_PX
    if (moved < -DRAG_PX)
      onHeightChange('tall')
    else if (moved > DRAG_PX && height === 'tall')
      onHeightChange('half')
    else if (moved > DRAG_PX)
      onClose()
  }
  // A tap, a key press or a screen reader's activation all arrive as a click.
  const onClick = () => {
    if (dragged.current) {
      dragged.current = false
      return
    }
    toggle()
  }

  return (
    <section
      ref={panelRef}
      aria-label={title}
      tabIndex={-1}
      data-height={height}
      className="absolute inset-x-0 bottom-0 z-20 flex flex-col border-t-2 border-base-300 bg-base-100 outline-none transition-[height] duration-200 motion-reduce:transition-none"
      style={{ height: HEIGHTS[height], transform: offset > 0 ? `translateY(${offset}px)` : undefined }}
    >
      <button
        type="button"
        className="flex h-6 w-full shrink-0 touch-none items-center justify-center"
        aria-label={height === 'half' ? `Expand ${title}` : `Shrink ${title}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null
          setOffset(0)
        }}
        onClick={onClick}
      >
        <span aria-hidden="true" className="h-1 w-10 bg-base-content/40" />
      </button>
      <div className="flex shrink-0 items-center gap-2 px-4">
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h2>
        {actions}
        <button type="button" className="btn btn-ghost btn-square -mr-2 min-h-11 min-w-11 text-xl" aria-label="Close" onClick={onClose}>✕</button>
      </div>
      {/* Keyed by the title: another menu opened in the same sheet starts at its top, not where the last one was left. */}
      <div key={title} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4" data-testid="docked-sheet-body">{children}</div>
    </section>
  )
}
