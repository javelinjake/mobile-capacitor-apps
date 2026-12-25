import type { RefObject } from 'react'
import { useEffect } from 'react'

/** Words that go on past the bottom of their page. They get a stop for Tab, and the page's own name to go with it. */
function reach(words: HTMLElement) {
  if (words.scrollHeight <= words.clientHeight) {
    for (const name of ['tabindex', 'role', 'aria-labelledby'])
      words.removeAttribute(name)
    return
  }
  words.tabIndex = 0
  words.setAttribute('role', 'region')
  const title = words.closest('[role="dialog"]')?.getAttribute('aria-labelledby')
  if (title)
    words.setAttribute('aria-labelledby', title)
}

/**
 * Lets somebody with a keyboard scroll whichever page is open in `box`. Only when there is something to scroll, so nobody
 * tabs through a stop that does nothing. It is done here once, because any page can be too long at the largest words.
 */
export function useReachable(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!box.current)
      return
    const { current: pages } = box
    const look = () => pages.querySelectorAll<HTMLElement>('.lf-more').forEach(reach)
    // Longer words, larger ones or a smaller page: one of these changes size.
    const sizes = new ResizeObserver(look)
    const watch = () => {
      sizes.disconnect()
      pages.querySelectorAll('.lf-more, .lf-more > *').forEach(part => sizes.observe(part))
      look()
    }
    watch()
    const swaps = new MutationObserver(watch)
    swaps.observe(pages, { childList: true, subtree: true })
    return () => {
      swaps.disconnect()
      sizes.disconnect()
    }
  }, [box])
}
