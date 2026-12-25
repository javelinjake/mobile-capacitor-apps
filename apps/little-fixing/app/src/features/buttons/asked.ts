/** A question over everything: "Start a new game?", or the one about counting. A page of the game’s own is not one. */
const question = () => document.querySelector('[aria-modal="true"]:not(.lf-page)')

/** Until it is answered, nothing under it can be pressed. */
export const isAsked = () => question() !== null

/** Backs out of it. Every question here takes Escape, and takes it for a no. False when nothing is being asked. */
export function sayNo(): boolean {
  const asked = question()
  asked?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  return asked !== null
}
