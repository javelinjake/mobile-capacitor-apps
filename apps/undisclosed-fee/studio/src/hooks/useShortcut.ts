import { useEffect, useRef } from 'react'

/** True while the person is typing somewhere, when a single-letter shortcut must not fire. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement))
    return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

export interface ShortcutOptions {
  /** Needs Cmd (Mac) or Ctrl, and then also works while typing is not happening. */
  mod?: boolean
  shift?: boolean
  enabled?: boolean
  /** Also fires while typing in a field: for Cmd+S, never for a single letter. */
  inFields?: boolean
}

/**
 * Runs `handler` when `key` is pressed anywhere on the page, but never while the person is typing in a field or a
 * dialog is open. Keys are matched case-blind (`a`, `/`, `z`).
 */
export function useShortcut(key: string, handler: (event: KeyboardEvent) => void, options: ShortcutOptions = {}) {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  const { mod = false, shift = false, enabled = true, inFields = false } = options
  useEffect(() => {
    if (!enabled)
      return
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || (typing(event.target) && !(inFields && mod)) || document.querySelector('[role="dialog"][aria-modal="true"]'))
        return
      if ((event.metaKey || event.ctrlKey) !== mod || event.shiftKey !== shift || event.altKey)
        return
      if (event.key.toLowerCase() !== key.toLowerCase())
        return
      event.preventDefault()
      latest.current(event)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [key, mod, shift, enabled, inFields])
}
