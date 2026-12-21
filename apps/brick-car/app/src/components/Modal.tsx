import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'

function stay() {}

/**
 * A centred panel over a dimmed screen, for choices that are not destructive (a destructive one uses `ConfirmDialog`).
 * Tapping outside it does nothing: choices are made with the buttons. Focus moves into it when it opens (to a control
 * marked `data-autofocus`, or the panel) and back when it closes, and Escape calls `onClose` when there is one.
 */
export function Modal({ title, children, actions, onClose }: { title: string, children?: ReactNode, actions: ReactNode, onClose?: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogFocus(true, panelRef, onClose ?? stay)
  return (
    <div className="absolute inset-0 z-50 grid place-items-center bg-base-300/80 p-4">
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="panel flex max-h-full w-full max-w-md flex-col gap-4 overflow-y-auto p-5 outline-none">
        <h2 id={titleId} className="text-xl">{title}</h2>
        {children && <div className="text-base font-semibold leading-snug">{children}</div>}
        <div className="flex flex-wrap justify-end gap-3">{actions}</div>
      </div>
    </div>
  )
}
