import { useLayoutEffect, useRef } from 'react'

/**
 * When a go is over, the buttons that were for playing it go. Whoever is using a keyboard or a screen reader may be on one of
 * them, and would be left nowhere, so they are put on the button that is still there. Give it what this gives you.
 */
export function useKeptPlace(isOver: boolean) {
  const main = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const at = document.activeElement
    if (isOver && (at === document.body || at?.closest('.invisible')))
      main.current?.focus({ preventScroll: true })
  }, [isOver])
  return main
}
