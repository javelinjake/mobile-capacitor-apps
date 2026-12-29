import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'
import { useFocusTrap } from './focus-trap'

/**
 * Focus for a modal dialog: when it opens, focus moves into it (to an element marked `data-autofocus` that can be
 * pressed, or the dialog itself, which needs `tabIndex={-1}`); Tab stays inside it (`useFocusTrap`); Escape inside it calls `onClose`; when it
 * closes, focus goes back to whatever had it before. If that is gone (a panel that replaced the buttons that opened
 * it), focus goes to the dialog around it instead of being lost. Keyboard and screen reader users then land in the
 * dialog and return to where they were.
 */
export function useDialogFocus(open: boolean, dialogRef: RefObject<HTMLElement | null>, onClose: () => void) {
  // Declared first so its listeners are gone before focus is handed back below.
  useFocusTrap(open, dialogRef)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open)
      return
    const dialog = dialogRef.current
    if (!dialog)
      return
    // The body means the opener has already gone (the panel replaced it): there is nothing to hand back to.
    const previous = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
    const host = dialog.parentElement?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"]') ?? null
    const target = dialog.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ?? dialog
    target.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape')
        return
      // A dialog inside another one closes alone.
      event.stopPropagation()
      onCloseRef.current()
    }
    dialog.addEventListener('keydown', onKeyDown)
    return () => {
      dialog.removeEventListener('keydown', onKeyDown)
      const back = previous?.isConnected ? previous : host?.isConnected ? host : null
      back?.focus({ preventScroll: true })
    }
  }, [open, dialogRef])
}

/**
 * Closes the sheet or dialog on top, if there is one, and says whether it did. For Android's Back button, which should
 * put away what is on top before it leaves the screen. It presses Escape, which every dialog here already closes on.
 */
export function closeTopDialog(): boolean {
  const dialog = [...document.querySelectorAll('[aria-modal="true"]')].at(-1)
  dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  return dialog !== undefined
}
