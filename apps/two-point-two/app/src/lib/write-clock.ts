/** Writes a time into a `ClockFace`, one digit to a slot. It changes only the digits that are different, and leaves React out of it. */
export function writeClock(face: HTMLElement, words: string) {
  const letters = words.padStart(face.childElementCount)
  for (const [index, slot] of [...face.children].entries()) {
    const letter = letters[index]!.trim()
    if (slot.textContent !== letter) {
      slot.textContent = letter
      if (index === 0)
        slot.className = letter ? 'slot' : ''
    }
  }
}
