import type { ReactNode } from 'react'
import type { DriveButton, DriveInput } from '@/lib/input/drive-input'
import { useEffect, useRef, useState } from 'react'

/**
 * A button that is held down. It owns its own pointer, so a thumb on this button and another on a different button
 * never interfere, and it lets go if the pointer is lost, cancelled or the screen is covered.
 */
export function HoldButton({ input, button, source, label, className = '', children }: { input: DriveInput, button: DriveButton, source: string, label: string, className?: string, children: ReactNode }) {
  const pointer = useRef<number | null>(null)
  const [down, setDown] = useState(false)

  const release = () => {
    pointer.current = null
    input.set(source, button, false)
    setDown(false)
  }

  useEffect(() => () => input.set(source, button, false), [input, source, button])

  return (
    <button
      type="button"
      aria-label={label}
      data-down={down}
      className={`hud-btn ${className}`}
      onPointerDown={(event) => {
        if (pointer.current !== null)
          return
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        catch {
          // A synthetic or already-ended pointer cannot be captured; the press still counts.
        }
        pointer.current = event.pointerId
        input.set(source, button, true)
        setDown(true)
      }}
      onPointerUp={(event) => {
        if (event.pointerId === pointer.current)
          release()
      }}
      onPointerCancel={(event) => {
        if (event.pointerId === pointer.current)
          release()
      }}
      onLostPointerCapture={(event) => {
        if (event.pointerId === pointer.current)
          release()
      }}
      onContextMenu={event => event.preventDefault()}
    >
      {children}
    </button>
  )
}
