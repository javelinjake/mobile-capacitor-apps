import type { ReactNode } from 'react'
import { useDialogFocus } from '@ld/react-utils'
import { SCRIM_CLASS } from '@ld/ui'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router'

export function ListGroup({ children, label, className = '' }: { children: ReactNode, label?: string, className?: string }) {
  return (
    <section className={`overflow-hidden rounded-box bg-base-100 ${className}`.trim()} aria-label={label}>
      <ul className="divide-y divide-base-300">{children}</ul>
    </section>
  )
}

export function ListItem({
  title,
  subtitle,
  to,
  onClick,
  end,
  leading,
}: {
  title: ReactNode
  subtitle?: ReactNode
  to?: string
  onClick?: () => void
  end?: ReactNode
  /** Something before the text: an avatar, an icon, a rank. */
  leading?: ReactNode
}) {
  const content = (
    <span className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left">
      {leading ? <span className="flex shrink-0 items-center">{leading}</span> : null}
      {/* Takes the room left by `end`, and truncates rather than being squeezed by it. */}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        {subtitle ? <span className="block truncate text-sm opacity-70">{subtitle}</span> : null}
      </span>
      {end ? <span className="flex shrink-0 items-center">{end}</span> : null}
    </span>
  )

  if (to) {
    return (
      <li>
        <NavLink to={to} className="block">{content}</NavLink>
      </li>
    )
  }

  if (onClick) {
    return (
      <li>
        <button type="button" className="block w-full" onClick={onClick}>{content}</button>
      </li>
    )
  }

  return <li>{content}</li>
}

export function Fab({ label, onClick }: { label: string, onClick: () => void }) {
  return (
    <button
      type="button"
      className="btn btn-primary btn-circle fixed right-4 z-30 min-h-14 min-w-14 text-2xl shadow-lg"
      style={{ bottom: 'calc(4.5rem + var(--safe-bottom))' }}
      onClick={onClick}
      aria-label={label}
    >
      +
    </button>
  )
}

export function OfflineBanner({ offline, pendingCount }: { offline: boolean, pendingCount: number }) {
  if (!offline && pendingCount === 0)
    return null

  const message = offline
    ? `You are offline${pendingCount > 0 ? ` · ${pendingCount} pending` : ''}`
    : `${pendingCount} pending`

  return (
    <div role="status" className="bg-warning px-4 py-2 text-center text-sm text-warning-content">
      {message}
    </div>
  )
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  // Focus moves into the sheet when it opens, Escape closes it, and focus goes back to what opened it.
  useDialogFocus(open, dialogRef, onClose)

  if (!open)
    return null

  // Drawn at the top of the page, not where it is used: inside a block that is animated or moved (a `Reveal`, a
  // swiped row), `fixed` means "fixed to that block", and the sheet would be a strip of it with the rest cut off
  // (docs/mobile-ux.md, "Choices and safety").
  return createPortal(
    // Padded at the top so a tall sheet stops below the status bar and camera, not under them. It ends at the
    // on-screen keyboard (`--ld-visible-height`, set by the shell while a text field has focus), so a field in a
    // sheet is never typed into blind; without a keyboard that is the whole screen, as before.
    <div className="fixed inset-x-0 top-0 z-40 flex items-end" style={{ height: 'var(--ld-visible-height, 100%)', paddingTop: 'calc(0.75rem + var(--safe-top))' }}>
      {/* Tapping outside closes it too. The close button in the title row is the one a screen reader finds. */}
      <button type="button" className={`absolute inset-0 ${SCRIM_CLASS}`} tabIndex={-1} aria-hidden="true" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full overflow-y-auto outline-none rounded-t-box bg-base-100 p-4"
        style={{ maxHeight: 'min(85dvh, 100%)', paddingBottom: 'calc(1rem + var(--safe-bottom))' }}
      >
        <div className="mb-3 flex items-center gap-2">
          <h2 className="min-w-0 flex-1 text-lg font-semibold">{title}</h2>
          <button type="button" className="btn btn-ghost btn-square -mr-2 min-h-11 min-w-11 text-xl" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function stay() {}

/**
 * A whole-screen dialog for something the player must answer before going on: no backdrop to tap away and no close
 * button, so the content's own buttons are the only ways out. Escape calls `onClose` only when one is given. Padded
 * by the safe areas, with its own scroll, so its last button is never under the home bar or off the bottom.
 */
export function ScreenDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose?: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogFocus(open, dialogRef, onClose ?? stay)

  if (!open)
    return null

  // Portalled to the top of the page for the same reason as `BottomSheet`.
  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      className="fixed inset-0 z-40 flex flex-col bg-base-300 outline-none"
      style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)' }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-center-safe overflow-y-auto p-4">
        {children}
      </div>
    </div>,
    document.body,
  )
}

export interface SheetAction {
  label: string
  /** A second, smaller line under the label: what picking it leads to ("2 of 4 played"). */
  description?: string
  onSelect: () => void
  destructive?: boolean
  /** Shown but not to be picked now; `description` says why. */
  disabled?: boolean
}

/**
 * A short list of choices in a sheet: which league, what to do with this one. Each choice is a solid button 56px
 * high in the app's display type, never a line of text, so it is plain that it can be pressed (docs/mobile-ux.md,
 * "Choices and safety").
 */
export function ActionSheet({
  open,
  title,
  actions,
  onClose,
}: {
  open: boolean
  title: string
  actions: SheetAction[]
  onClose: () => void
}) {
  return (
    <BottomSheet open={open} title={title} onClose={onClose}>
      <div className="flex flex-col gap-2">
        {actions.map(action => (
          <button
            key={action.label}
            type="button"
            disabled={action.disabled}
            className={`btn h-auto min-h-14 flex-col items-stretch justify-center gap-0.5 py-2 text-left ${action.destructive ? 'btn-error' : 'btn-neutral'}`}
            onClick={() => {
              action.onSelect()
              onClose()
            }}
          >
            <span className="ld-display text-xl">{action.label}</span>
            {action.description ? <span className="ld-label text-xs opacity-70">{action.description}</span> : null}
          </button>
        ))}
      </div>
    </BottomSheet>
  )
}

/**
 * True when nothing that scrolls this element is scrolled down. Inside `MobileShell` the page never scrolls (only
 * `ScreenContent` does), so `window.scrollY` alone is always 0.
 */
function isScrolledToTop(element: HTMLElement): boolean {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollTop > 0)
      return false
  }
  return window.scrollY <= 0
}

/**
 * Pull down from the top of the list to refresh it. The pull is a touch gesture, so a Refresh button sits first
 * inside: hidden until it has keyboard focus, and always there for a screen reader, which cannot pull. Nothing about
 * it shows to a player using touch alone (docs/mobile-ux.md, "Feel").
 */
export function PullToRefresh({ children, onRefresh, refreshLabel = 'Refresh' }: {
  children: ReactNode
  onRefresh: () => Promise<void> | void
  /** The hidden button's words, e.g. "Refresh notes". */
  refreshLabel?: string
}) {
  const startY = useRef<number | null>(null)

  return (
    <div
      className="relative"
      onTouchStart={(event) => {
        startY.current = isScrolledToTop(event.currentTarget) ? event.touches[0]?.clientY ?? null : null
      }}
      onTouchEnd={(event) => {
        const start = startY.current
        startY.current = null
        const end = event.changedTouches[0]?.clientY ?? 0
        if (start !== null && end - start > 72)
          void onRefresh()
      }}
    >
      <button
        type="button"
        className="btn btn-neutral sr-only min-h-11 focus:not-sr-only focus:absolute focus:left-1/2 focus:top-2 focus:z-10 focus:-translate-x-1/2"
        onClick={() => void onRefresh()}
      >
        {refreshLabel}
      </button>
      {children}
    </div>
  )
}

/**
 * A row with one action button always showing at its end (Delete, Leave). There is no swipe: the button is a plain
 * button, so it is in reach of a thumb, a keyboard and a screen reader alike. Give `actionName` when several rows
 * share the same label ("Delete" on every note), so each button says which row it acts on. A destructive action
 * still asks first (`ConfirmDialog`) in `onAction`.
 */
export function RowAction({ children, actionLabel, actionName, onAction }: {
  children: ReactNode
  actionLabel: string
  /** The button's full name for a screen reader, e.g. "Delete Monday's note". Defaults to `actionLabel`. */
  actionName?: string
  onAction: () => void
}) {
  return (
    <div className="flex items-stretch">
      <div className="min-w-0 flex-1">{children}</div>
      <button type="button" className="btn btn-error min-h-11 rounded-none" aria-label={actionName} onClick={onAction}>{actionLabel}</button>
    </div>
  )
}
