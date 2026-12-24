import { useEffect, useEffectEvent } from 'react'

const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** For a keyboard: arrows move the sight, and Space throws when tapping to throw. A sheet on top has the keys instead. */
export function useThrowKeys({ onArrow, onSpace }: { onArrow: (across: number, down: number) => void, onSpace?: () => void }) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (document.querySelector('[aria-modal="true"]'))
      return
    const arrow = ARROWS[event.key]
    if (arrow) {
      event.preventDefault()
      onArrow(...arrow)
    }
    // Space on a button presses that button.
    else if (event.key === ' ' && onSpace && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      onSpace()
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])
}
