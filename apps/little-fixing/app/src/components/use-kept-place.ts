import type { RefObject } from 'react'
import { useEffect, useLayoutEffect, useRef } from 'react'

/** What they were on is not on the page any more, cannot be seen, or cannot be pressed. */
function hasGone(page: HTMLElement): boolean {
  const at = document.activeElement
  return !at || at === document.body || (page.contains(at) && (at.matches(':disabled') || at.closest('.invisible') !== null))
}

const canBePressed = (button: HTMLButtonElement) => !button.disabled && !button.closest('.invisible')

/** A key they are still leaning on was for whatever was there before. This starts with the next press. */
function waitForTheNextPress(button: HTMLButtonElement) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat)
      event.preventDefault()
    else
      button.removeEventListener('keydown', onKeyDown)
  }
  button.addEventListener('keydown', onKeyDown)
}

/**
 * Keeps the place of whoever is not using a finger. A page changes as you play it, and the button you were on can go: "Not
 * now" once there is no going back, or the one you hold. When there is only one button left to press at the foot, that is
 * where you are. When something on the mat is next, and marked `data-main` for A, you are on that. Otherwise, while there
 * are more buttons you are on the page itself, and so you are when it turns into another page, to hear what it is called.
 */
export function useKeptPlace(page: RefObject<HTMLElement | null>, title: string) {
  const isOpen = useRef(false)
  const was = useRef(title)
  /** On the page only until there is one button to go to. Anybody who has moved since has a place of their own. */
  const isBetween = useRef(false)
  useLayoutEffect(() => {
    const here = page.current
    const isAnother = was.current !== title
    was.current = title
    // Until it is open, the place to keep is on whatever opened it.
    if (!here || !isOpen.current)
      return
    isBetween.current &&= document.activeElement === here
    if (!isBetween.current && !hasGone(here))
      return
    const onTheMat = isAnother ? null : here.querySelector<HTMLElement>('.lf-mat [data-main]')
    if (onTheMat) {
      isBetween.current = false
      return onTheMat.focus({ preventScroll: true })
    }
    const [main, ...others] = [...here.querySelectorAll<HTMLButtonElement>('.lf-foot button')].filter(canBePressed)
    isBetween.current = !isAnother && (!main || others.length > 0)
    if (!main || others.length > 0 || isAnother)
      return here.focus({ preventScroll: true })
    waitForTheNextPress(main)
    main.focus({ preventScroll: true })
  })
  useEffect(() => {
    isOpen.current = true
    return () => {
      isOpen.current = false
    }
  }, [])
}
