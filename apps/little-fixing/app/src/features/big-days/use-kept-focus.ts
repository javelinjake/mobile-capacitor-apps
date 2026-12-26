import { useEffect } from 'react'

/**
 * A button that goes away as you press it takes the keyboard with it, and then nothing on the page hears an arrow or Escape.
 * This hands it to the page itself, for a page whose buttons change as you go along.
 */
export function useKeptFocus() {
  useEffect(() => {
    if (document.activeElement === document.body)
      document.querySelector<HTMLElement>('.lf-matted[role="dialog"]')?.focus({ preventScroll: true })
  })
}
