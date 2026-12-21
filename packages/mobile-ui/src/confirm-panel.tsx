import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useRef } from 'react'

export type ConfirmTone = 'neutral' | 'warning' | 'error'

const TONE: Record<ConfirmTone, string> = {
  neutral: 'btn-neutral',
  warning: 'btn-warning',
  error: 'btn-primary',
}

/**
 * "Are you sure?" shown inside the sheet that asked, in place of its buttons, so there is no second dialog on top and
 * the answers stay at the bottom where the thumb is. The confirm button takes the tone of the action it confirms
 * (warning for leaving, error for ending). It does not close the sheet: the caller does, in `onConfirm`.
 *
 * Focus moves to the safe answer when it appears and stays in it, Escape answers no, and focus goes back (to what
 * asked, or the sheet around it) when it goes.
 */
export function ConfirmPanel({ title, body, confirmLabel, cancelLabel = 'No, go back', tone = 'neutral', onConfirm, onCancel, children }: {
  title: string
  body?: string
  confirmLabel: string
  cancelLabel?: string
  tone?: ConfirmTone
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(true, ref, onCancel)

  return (
    <div ref={ref} role="alertdialog" aria-label={title} tabIndex={-1} className="flex flex-col gap-3 outline-none">
      <p className="text-xl font-bold">{title}</p>
      {body ? <p className="text-sm">{body}</p> : null}
      {children}
      <div className="flex flex-col gap-2">
        <button type="button" className={`btn min-h-12 ${TONE[tone]}`} onClick={onConfirm}>{confirmLabel}</button>
        <button type="button" className="btn btn-ghost min-h-12" data-autofocus onClick={onCancel}>{cancelLabel}</button>
      </div>
    </div>
  )
}
