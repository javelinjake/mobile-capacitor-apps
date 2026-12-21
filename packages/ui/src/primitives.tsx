import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { SCRIM_CLASS } from './scrim'

export function MotionFade({ children, className = '' }: { children: ReactNode, className?: string }) {
  return <div className={`ld-fade-in ${className}`}>{children}</div>
}

/**
 * A screen that is loading. On its own it fills the screen. `inline` is for one part of a screen that waits while the
 * rest stays put (the body under a header and tabs, a table under its switch): a short block with no background, so
 * the frame around it does not move (docs/mobile-ux.md, "Feel").
 */
export function LoadingState({ message, inline = false }: { message: string, inline?: boolean }) {
  return (
    <div className={`flex items-center justify-center p-6 ${inline ? 'min-h-32' : 'min-h-dvh bg-base-200'}`} role="status">
      <span className="loading loading-spinner loading-md" />
      <span className="ml-3">{message}</span>
    </div>
  )
}

export function EmptyState({ title, body }: { title: string, body?: string }) {
  return (
    <div className="rounded-box bg-base-100 p-6 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {body ? <p className="mt-2 text-sm opacity-70">{body}</p> : null}
    </div>
  )
}

export function ErrorState({ title, body }: { title: string, body?: string }) {
  return (
    <div className="alert alert-error" role="alert">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {body ? <p className="text-sm">{body}</p> : null}
      </div>
    </div>
  )
}

export function InlineAlert({ children }: { children: ReactNode }) {
  return <div className="alert alert-info text-sm">{children}</div>
}

export function StatusBadge({ children, pending = false }: { children: ReactNode, pending?: boolean }) {
  return <span className={`badge badge-sm ${pending ? 'badge-warning' : 'badge-ghost'}`}>{children}</span>
}

export function ThemeToggle({
  theme,
  darkTheme = 'dracula',
  onToggle,
}: {
  theme: string
  /** The app's dark theme, from its theme config (`useTheme().darkTheme`). The template's is `dracula`. */
  darkTheme?: string
  onToggle: () => void
}) {
  const dark = theme === darkTheme
  return (
    // The accessible name must contain the visible text, so voice control ("tap Dark") works.
    <button type="button" className="btn btn-ghost btn-sm" onClick={onToggle} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>
      {dark ? 'Light' : 'Dark'}
    </button>
  )
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  // Focus starts on Cancel (the safe choice), Escape cancels, and focus returns to what opened it.
  useDialogFocus(open, dialogRef, onCancel)

  if (!open)
    return null

  // Drawn at the top of the page, not where it is used: inside a block that is animated or moved, `fixed` means
  // "fixed to that block", and the dialog would be boxed in by it (docs/mobile-ux.md, "Choices and safety").
  return createPortal(
    // Inset by the safe areas (`--safe-*` from @ld/mobile-ui/safe-area.css) so the dialog never sits under the status
    // bar, camera or gesture bar of an edge-to-edge app.
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center ${SCRIM_CLASS}`}
      style={{ paddingTop: 'calc(1rem + var(--safe-top, 0px))', paddingBottom: 'calc(1rem + var(--safe-bottom, 0px))' }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="max-h-full w-full max-w-sm overflow-y-auto rounded-box bg-base-100 p-4">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm opacity-80">{body}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" data-autofocus onClick={onCancel}>Cancel</button>
          <button type="button" className="btn btn-error" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
