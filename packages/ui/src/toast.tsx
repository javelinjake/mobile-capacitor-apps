import type { ReactNode } from 'react'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'

export interface Toast {
  id: number
  message: string
  tone?: 'info' | 'success' | 'error'
  /** How many times this same message was pushed while it showed. */
  count: number
}

interface ToastContextValue {
  push: (message: string, tone?: Toast['tone']) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const PLACEMENTS = {
  'top-end': 'toast-top toast-end',
  'top-center': 'toast-top toast-center',
  'bottom-center': 'toast-bottom toast-center',
} as const

/** How long a toast shows, from its last push. */
export const TOAST_MS = 3200
/** Older toasts peeking out behind the newest: the rest wait out of sight. */
const PEEKS = 2

const toneClass = (tone: Toast['tone']) => (tone === 'error' ? 'alert-error' : tone === 'success' ? 'alert-success' : 'alert-info')

/**
 * Toasts for the whole app, stacked: the newest shows in full and up to two older ones peek out behind it, so however
 * many arrive at once they never cover more of the screen than one. The same message pushed again while it shows is
 * one toast with a count ("×7") and a fresh timer. They sit inside the safe area, so on a phone with a notch or a
 * status bar they never cover the clock or the battery. `placement` picks the corner; the default is the top right.
 */
export function ToastProvider({ children, placement = 'top-end' }: { children: ReactNode, placement?: keyof typeof PLACEMENTS }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef(new Map<number, number>())
  const nextId = useRef(1)

  const expireLater = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id))
    timers.current.set(id, window.setTimeout(() => {
      timers.current.delete(id)
      setToasts(current => current.filter(toast => toast.id !== id))
    }, TOAST_MS))
  }, [])

  const push = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    setToasts((current) => {
      const same = current.find(toast => toast.message === message && toast.tone === tone)
      if (same) {
        expireLater(same.id)
        // Counted, and brought to the front.
        return [...current.filter(toast => toast !== same), { ...same, count: same.count + 1 }]
      }
      const id = nextId.current++
      expireLater(id)
      return [...current, { id, message, tone, count: 1 }]
    })
  }, [expireLater])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(timer => window.clearTimeout(timer))
  }, [])

  const value = useMemo(() => ({ push }), [push])
  const newest = toasts.at(-1)
  // Behind the newest, nearest first.
  const behind = toasts.slice(0, -1).reverse().slice(0, PEEKS)
  const below = placement !== 'bottom-center'

  return (
    <ToastContext value={value}>
      {children}
      <div
        className={`toast ${PLACEMENTS[placement]} z-50`}
        // The `--safe-*` insets from @ld/mobile-ui/safe-area.css, which also carry Android's real values.
        style={{ paddingTop: 'var(--safe-top, 0px)', paddingBottom: 'var(--safe-bottom, 0px)', paddingLeft: 'var(--safe-left, 0px)', paddingRight: 'var(--safe-right, 0px)' }}
        // The one live region, always in the page so a screen reader is already listening when a toast lands, and
        // read whole (`aria-atomic`) so a count going up reads the message with it. The toast inside has no role of
        // its own: a `status` in here made a second live region, and each toast was read out twice.
        aria-live="polite"
        aria-atomic="true"
        data-toast-region=""
      >
        {newest
          ? (
              <div className="relative" style={{ marginBottom: below ? behind.length * 8 : 0, marginTop: below ? 0 : behind.length * 8 }}>
                {behind.map((toast, at) => (
                  <div
                    key={toast.id}
                    aria-hidden="true"
                    data-toast-peek=""
                    className={`alert ${toneClass(toast.tone)} absolute inset-0 overflow-hidden transition-transform`}
                    style={{ transform: `translateY(${(below ? 1 : -1) * (at + 1) * 8}px) scale(${1 - (at + 1) * 0.05})`, zIndex: PEEKS - at, opacity: 1 - (at + 1) * 0.2 }}
                  />
                ))}
                <div key={newest.id} data-toast="" className={`alert ${toneClass(newest.tone)} relative`} style={{ zIndex: PEEKS + 1 }}>
                  <span>{newest.message}</span>
                  {newest.count > 1 ? <span className="badge badge-sm font-bold">{`×${newest.count}`}</span> : null}
                </div>
              </div>
            )
          : null}
      </div>
    </ToastContext>
  )
}

export function useToast() {
  const context = use(ToastContext)
  if (!context)
    throw new Error('useToast must be used within ToastProvider')

  return context
}
