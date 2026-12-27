import { useCallback, useEffect, useRef } from 'react'

/**
 * For a page whose arrows go to rows of its own: the keyboard goes along with the outline, so that Enter presses what has it
 * round it, and somebody listening hears what that is. Call what it gives you when an arrow has moved.
 */
export function useFollowedFocus() {
  const hasMoved = useRef(false)
  useEffect(() => {
    if (!hasMoved.current)
      return
    hasMoved.current = false
    document.querySelector<HTMLElement>('.lf-matted [data-picked]')?.focus({ preventScroll: true })
  })
  return useCallback(() => {
    hasMoved.current = true
  }, [])
}
