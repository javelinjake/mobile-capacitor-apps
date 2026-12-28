import type { HTMLAttributes, PointerEvent } from 'react'
import { useEffect, useMemo, useRef } from 'react'

const HOLD_KEYS = ['z', ' ', 'enter']
/** Milliseconds. Sooner than this and it is the rest of a double tap on whatever opened the page, before you have seen it. */
const TOO_SOON = 450

/**
 * Holding, with whatever you have: a thumb on the picture or on the button, or a key. It holds while anything holds it, and
 * lets go when the page goes away, the call comes in or the finger slides off.
 */
export function useHold(onHold: (isHeld: boolean) => void): HTMLAttributes<HTMLElement> {
  const holding = useRef(new Set<string>())
  const latest = useRef(onHold)
  useEffect(() => {
    latest.current = onHold
  })

  const opened = useRef(Number.POSITIVE_INFINITY)
  useEffect(() => {
    opened.current = performance.now()
  }, [])

  const press = useMemo(() => (what: string, isDown: boolean) => {
    if (isDown && !(performance.now() - opened.current >= TOO_SOON))
      return
    const before = holding.current.size
    if (isDown)
      holding.current.add(what)
    else
      holding.current.delete(what)
    if ((before > 0) !== (holding.current.size > 0))
      latest.current(holding.current.size > 0)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const isDown = event.type === 'keydown'
      // Letting go always counts, whatever else is held by then.
      if (!HOLD_KEYS.includes(key) || (isDown && (event.ctrlKey || event.metaKey || event.altKey)))
        return
      // Space and Enter on another button press that button.
      const button = event.target instanceof Element ? event.target.closest('button, input') : null
      if (key !== 'z' && button && !button.hasAttribute('data-hold') && isDown)
        return
      if (key !== 'z' && (!button || button.hasAttribute('data-hold')))
        event.preventDefault()
      if (!event.repeat)
        press(`key ${key}`, isDown)
    }
    const letGo = () => {
      for (const what of [...holding.current])
        press(what, false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', letGo)
    document.addEventListener('visibilitychange', letGo)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', letGo)
      document.removeEventListener('visibilitychange', letGo)
    }
  }, [press])

  return useMemo(() => {
    const letGo = (event: PointerEvent<HTMLElement>) => press(`finger ${event.pointerId}`, false)
    return {
      onPointerDown(event) {
        if (event.button > 0)
          return
        // The finger is ours wherever it goes from here, so sliding a little does not let go.
        event.currentTarget.setPointerCapture?.(event.pointerId)
        press(`finger ${event.pointerId}`, true)
      },
      onPointerUp: letGo,
      onPointerCancel: letGo,
      onLostPointerCapture: letGo,
    }
  }, [press])
}
