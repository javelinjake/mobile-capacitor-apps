import { useCallback, useEffect, useRef } from 'react'

/**
 * For a page whose arrows go to rows of its own: the keyboard goes along with the outline, so that Enter presses what has it
 * round it, and somebody listening hears what that is. `outlined` is a name for whatever has the outline. Call what it gives
 * you when an arrow is pressed: a picture that moves draws the page again in between, and that is not the arrow arriving.
 */
export function useFollowedFocus(outlined: string) {
  const isArrow = useRef(false)
  useEffect(() => {
    if (isArrow.current)
      document.querySelector<HTMLElement>('.lf-matted [data-picked]')?.focus({ preventScroll: true })
    isArrow.current = false
  }, [outlined])
  return useCallback(() => {
    isArrow.current = true
  }, [])
}
