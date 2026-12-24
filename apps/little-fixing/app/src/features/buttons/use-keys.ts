import type { Direction } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { useEffect } from 'react'

const WALK: Record<string, Direction> = {
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}

/** A keyboard: arrows or WASD to walk, Z, Enter or Space for A, X or Escape for B. */
export function useKeys(session: Pick<Session, 'hold' | 'pressA' | 'pressB'>) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      const key = event.key.toLowerCase()
      // An open page has the arrows, Enter and Escape to itself. A and B still work on it.
      const isForThePage = key !== 'z' && key !== 'x' && target?.closest('[role="dialog"]')
      if (event.ctrlKey || event.metaKey || event.altKey || isForThePage)
        return
      const direction = WALK[key]
      if (direction) {
        event.preventDefault()
        // A repeat is the same press going on: after a turn has let go of it, it stays let go.
        if (!event.repeat)
          session.hold(`key ${key}`, direction)
        return
      }
      if (event.repeat)
        return
      // Enter and Space on a button already press that button.
      const isOnButton = target?.closest('button') !== null && target !== null
      if (key === 'z' || ((key === 'enter' || key === ' ') && !isOnButton))
        session.pressA()
      else if (key === 'x' || key === 'escape')
        session.pressB()
    }
    // Always let go, wherever the key comes up.
    const onKeyUp = (event: KeyboardEvent) => session.hold(`key ${event.key.toLowerCase()}`, null)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [session])
}
