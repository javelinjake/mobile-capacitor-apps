import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { SCRIM_CLASS } from '@ld/ui'
import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'

/** A white card over a day that is not running: before it starts, or while it is paused. */
export function PlayCard({ title, onClose, children }: { title: string, onClose: () => void, children: ReactNode }) {
  const card = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogFocus(true, card, onClose)
  return createPortal(
    <div className={`fixed inset-0 z-30 flex items-center justify-center overflow-y-auto px-[1.125rem] ${SCRIM_CLASS}`} style={{ paddingTop: 'calc(1rem + var(--safe-top))', paddingBottom: 'calc(1rem + var(--safe-bottom))' }}>
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="ld-rise my-auto flex w-full max-w-[24rem] flex-col gap-2.5 rounded-[1.625rem] bg-white p-5 text-night outline-none">
        <h2 id={titleId} className="text-[1.6875rem] font-extrabold leading-tight">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
