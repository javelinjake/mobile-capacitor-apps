import type { RefObject } from 'react'
import { useEffect } from 'react'

const TABBABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/** Open traps, newest last. Only the newest one acts, so a dialog opened from a sheet does not fight it for focus. */
const traps: HTMLElement[] = []

function tabbables(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>(TABBABLE)].filter(element => !element.closest('[hidden], [inert], [aria-hidden="true"]'))
}

/**
 * Keeps keyboard focus inside a modal (`aria-modal`) while `active`: Tab and Shift+Tab wrap around its controls, and
 * focus that lands outside it is brought back. Use it with `useDialogFocus`, which already calls it.
 */
export function useFocusTrap(active: boolean, containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!active)
      return
    const container = containerRef.current
    if (!container)
      return
    traps.push(container)
    const isNewest = () => traps[traps.length - 1] === container

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !isNewest())
        return
      const items = tabbables(container)
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement
      if (!first || !last) {
        event.preventDefault()
        container.focus({ preventScroll: true })
        return
      }
      const outside = !(current instanceof Node) || !container.contains(current)
      if (event.shiftKey && (outside || current === first || current === container)) {
        event.preventDefault()
        last.focus({ preventScroll: true })
      }
      else if (!event.shiftKey && (outside || current === last)) {
        event.preventDefault()
        first.focus({ preventScroll: true })
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!isNewest() || !container.isConnected || !(event.target instanceof Node) || container.contains(event.target))
        return
      const back = tabbables(container)[0] ?? container
      back.focus({ preventScroll: true })
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      const index = traps.lastIndexOf(container)
      if (index >= 0)
        traps.splice(index, 1)
    }
  }, [active, containerRef])
}
