/** A control that is held down (a direction, a pedal), or that works the moment a thumb lands. */
const HELD = '[data-hold]'

/**
 * Tells the phone to leave a finger on a `data-hold` control alone. Without it, half a second into holding a button down
 * Android decides it is a long press and gives its own buzz, on top of the tick the press already had. The control has to
 * work from pointer events: the browser makes no click from a touch on it. Returns the clean-up.
 */
export function guardHeldControls(): () => void {
  const onTouchStart = (event: TouchEvent) => {
    if (event.target instanceof Element && event.target.closest(HELD))
      event.preventDefault()
  }
  // Not passive, or the browser would carry on as if nothing had been said.
  const options = { capture: true, passive: false }
  document.addEventListener('touchstart', onTouchStart, options)
  return () => document.removeEventListener('touchstart', onTouchStart, options)
}
