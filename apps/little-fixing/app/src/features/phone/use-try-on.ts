import type { RefObject } from 'react'
import type { Shell } from '@/lib/prefs'
import { useLayoutEffect } from 'react'
import { getPrefs } from '@/lib/prefs'

/**
 * Dresses the handheld round this page in another shell while you look. It is only ever painted on, never stored, so
 * leaving the page, or the app, always puts back the one you chose.
 */
export function useTryOn(page: RefObject<HTMLElement | null>, shell: Shell) {
  useLayoutEffect(() => {
    const handheld = page.current?.closest<HTMLElement>('[data-shell]')
    if (!handheld)
      return
    handheld.dataset.shell = shell
    return () => {
      handheld.dataset.shell = getPrefs().shell
    }
  }, [page, shell])
}
