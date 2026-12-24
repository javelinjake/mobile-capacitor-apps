import type { Day } from '@ld/half-time-core'
import type { Play } from './use-play'
import { NUMBERS } from '@ld/half-time-core'
import { useEffect, useRef } from 'react'
import { useSettings } from '@/lib/save/game'

/** GW for each press of an arrow. Held down, it repeats. */
const GAS_STEP = 0.2

export function nextGas(gas: number, by: number): number {
  return Math.round(Math.min(NUMBERS.GAS_MOST, Math.max(NUMBERS.GAS_LEAST, gas + by)) * 10) / 10
}

export function nextImports(imports: number, by: number): number {
  return Math.min(NUMBERS.IMPORTS_MOST, Math.max(0, imports + by))
}

/**
 * The whole game on a keyboard: left and right for gas, space for hydro, up and down for imports, P to pause. Space is
 * always hydro while a day is running, whatever has focus; Enter presses the button that has it.
 */
export function useKeys(day: Day, play: Play) {
  const { tapHydro } = useSettings()
  const latest = useRef({ play, tapHydro })
  useEffect(() => {
    latest.current = { play, tapHydro }
  })
  const isRunning = play.phase === 'running'

  useEffect(() => {
    if (!isRunning)
      return

    function keyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey)
        return
      const { play: { ask, evening: { wants }, pause }, tapHydro: isTapped } = latest.current
      const isNew = !event.repeat
      const actions: Record<string, (() => void) | undefined> = {
        'ArrowLeft': () => ask({ gas: nextGas(wants.gas, -GAS_STEP) }),
        'ArrowRight': () => ask({ gas: nextGas(wants.gas, GAS_STEP) }),
        'ArrowUp': day.controls.includes('imports') ? () => ask({ imports: nextImports(wants.imports, NUMBERS.IMPORTS_STEP) }) : undefined,
        'ArrowDown': day.controls.includes('imports') ? () => ask({ imports: nextImports(wants.imports, -NUMBERS.IMPORTS_STEP) }) : undefined,
        ' ': day.controls.includes('hydro') ? () => isNew && ask({ hydro: isTapped ? !wants.hydro : true }) : undefined,
        'p': pause,
        'P': pause,
        'Escape': pause,
      }
      const action = actions[event.key]
      if (!action)
        return
      event.preventDefault()
      action()
    }

    function keyUp(event: KeyboardEvent) {
      if (event.key !== ' ')
        return
      // Otherwise the browser presses whichever button has focus.
      event.preventDefault()
      if (!latest.current.tapHydro)
        latest.current.play.ask({ hydro: false })
    }

    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
    }
  }, [day, isRunning])
}
