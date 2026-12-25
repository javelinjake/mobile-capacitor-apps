import { useCallback, useEffect, useRef } from 'react'

/** Milliseconds a page is up before A works on it, so a thumb still tapping through somebody's words never buys anything. */
export const LOOK_FIRST = 500

/**
 * What A presses on a page: the main button at the foot of it, or one that is marked. Only when there is no doubt: two of
 * them, or one that cannot be pressed yet, and A does nothing. Buying the ticket is not marked, because that is real money.
 */
export function mainButton(page: ParentNode | null, openFor: number): HTMLElement | null {
  if (!page || openFor < LOOK_FIRST)
    return null
  const [main, ...others] = page.querySelectorAll<HTMLButtonElement>('.lf-foot .btn-primary, [data-main]')
  const isReady = main && others.length === 0 && !main.disabled && main.getAttribute('aria-disabled') !== 'true'
  return isReady ? main : null
}

/** Put `box` round the page that is open, and `press` presses its main button. */
export function useMainButton(page: object | null) {
  const box = useRef<HTMLDivElement>(null)
  const openedAt = useRef(0)
  useEffect(() => {
    openedAt.current = performance.now()
  }, [page])
  const press = useCallback(() => mainButton(box.current, performance.now() - openedAt.current)?.click(), [])
  return { box, press }
}
