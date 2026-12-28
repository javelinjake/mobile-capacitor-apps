import type { PointerEvent } from 'react'
import type { Phase, useDrive } from './use-drive'
import type { Steering } from '@/lib/settings'
import { useEffect, useRef } from 'react'

const ON_A_BUTTON = 'button, a, [role="dialog"]'
const isOnButton = (target: EventTarget | null) => target instanceof Element && target.closest(ON_A_BUTTON) !== null

/**
 * Thumbs and keys. The whole screen steers, apart from its buttons, and the first press is also what sets off. On a
 * keyboard: the arrows steer, Space goes again, and Escape pauses.
 */
export function useSteering({ phase, thumbs, start, pause }: ReturnType<typeof useDrive>, steering: Steering) {
  const latest = useRef<{ phase: Phase, start: () => void, pause: () => void }>({ phase, start, pause })
  latest.current = { phase, start, pause }
  thumbs.setSteering(steering)

  useEffect(() => {
    const lift = (event: globalThis.PointerEvent) => thumbs.lift(event.pointerId)
    const key = (event: KeyboardEvent) => {
      const { phase, start, pause } = latest.current
      const isDown = event.type === 'keydown'
      const canDrive = phase === 'ready' || phase === 'driving'
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (!canDrive && isDown)
          return
        event.preventDefault()
        thumbs.key(event.key === 'ArrowLeft' ? 'left' : 'right', isDown)
        if (isDown && phase === 'ready')
          start()
      }
      else if (isDown && !event.repeat && event.key === ' ' && (phase === 'ready' || phase === 'done') && !isOnButton(event.target)) {
        event.preventDefault()
        start()
      }
      else if (isDown && event.key === 'Escape' && phase === 'driving') {
        event.preventDefault()
        pause()
      }
    }
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', lift)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    return () => {
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', lift)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
    }
  }, [thumbs])

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (isOnButton(event.target) || (phase !== 'ready' && phase !== 'driving'))
        return
      const { left, width } = event.currentTarget.getBoundingClientRect()
      thumbs.press(event.pointerId, event.clientX, left + width / 2)
      if (phase === 'ready')
        start()
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => thumbs.move(event.pointerId, event.clientX),
    // Holding a thumb down is how you steer, and not how you ask for a menu.
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  }
}
