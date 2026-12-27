import { useEffect, useRef } from 'react'

/**
 * A button that goes away as you press it takes the keyboard with it, and then nothing on the page hears an arrow or Escape.
 * This hands it to the filled button at the foot of the page, so that Enter goes on, or to the page itself until there is one.
 * It is for a page whose buttons change as you go along.
 */
export function useKeptFocus() {
  const isOnThePage = useRef(false)
  useEffect(() => {
    const page = document.querySelector<HTMLElement>('.lf-matted[role="dialog"]')
    const isWaiting = isOnThePage.current && document.activeElement === page
    if (document.activeElement !== document.body && !isWaiting)
      return
    const main = page?.querySelector<HTMLElement>('.lf-foot .btn-primary:not(:disabled)')
    isOnThePage.current = !main
    if (main || !isWaiting)
      (main ?? page)?.focus({ preventScroll: true })
  })
}
