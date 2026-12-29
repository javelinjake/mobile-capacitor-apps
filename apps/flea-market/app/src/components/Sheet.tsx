import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { COLUMN } from './Screen'
import { Scroller } from './Scroller'

interface SheetProps {
  /** What a screen reader calls it. */
  label: string
  /** Escape, Android’s Back and a tap outside. */
  onClose: () => void
  children: ReactNode
  /** Under the part that scrolls, so it can always be reached. */
  actions?: ReactNode
}

/**
 * Paper over the bottom of the stall, for talking to somebody and for the end of the day. Drawn at the top of the page,
 * so nothing that moves under it can move it. It is only as tall as what is on it, and never under the status bar.
 */
export function Sheet({ label, onClose, children, actions }: SheetProps) {
  const dialog = useRef<HTMLDivElement>(null)
  useDialogFocus(true, dialog, onClose)

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end" style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}>
      <button type="button" className="scrim fade-in absolute inset-0" tabIndex={-1} aria-hidden="true" data-haptics="none" onClick={onClose} />
      <div ref={dialog} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className="sheet-up relative flex max-h-full w-full flex-col rounded-t-3xl bg-base-100 text-base-content outline-none">
        <Scroller className={`${COLUMN} flex min-h-0 flex-1 flex-col px-[1.125rem] pb-1 pt-6 short:pt-4`}>{children}</Scroller>
        <div className={`${COLUMN} shrink-0 px-[1.125rem] pt-3`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1rem)' }}>{actions}</div>
      </div>
    </div>,
    document.body,
  )
}
