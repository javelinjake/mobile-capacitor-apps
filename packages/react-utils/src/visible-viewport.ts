import { useEffect } from 'react'

const VAR = '--ld-visible-height'

function isTextField(element: Element | null): boolean {
  if (!element)
    return false
  if (element instanceof HTMLTextAreaElement || (element instanceof HTMLElement && element.isContentEditable))
    return true
  return element instanceof HTMLInputElement && !['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'file', 'color'].includes(element.type)
}

/**
 * The height above the on-screen keyboard, as `--ld-visible-height` on `<html>`, so a screen sized with
 * `height: var(--ld-visible-height, 100dvh)` ends at the keyboard instead of running under it.
 *
 * Only needed where the keyboard overlays the page without shrinking the viewport: Safari on iPhone, and an iOS app
 * whose keyboard resize is `body`. Android, Chrome (`interactive-widget=resizes-content`) and an iOS app with resize
 * `native` already shrink `100dvh`; there the visual viewport matches it and the variable is left unset. It is set
 * only while a text field has focus, so pinch zoom never resizes the app. Safari also scrolls the page to the field;
 * the page is put back, since the resized screen already shows it.
 */
export function useVisibleViewport(): void {
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? undefined : window.visualViewport
    if (!viewport)
      return
    const root = document.documentElement
    let frame = 0

    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const covered = window.innerHeight - viewport.height
        if (isTextField(document.activeElement) && covered > 80) {
          root.style.setProperty(VAR, `${Math.round(viewport.height)}px`)
          if (window.scrollY !== 0 || viewport.offsetTop !== 0)
            window.scrollTo(0, 0)
        }
        else {
          root.style.removeProperty(VAR)
        }
      })
    }

    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
      root.style.removeProperty(VAR)
    }
  }, [])
}
