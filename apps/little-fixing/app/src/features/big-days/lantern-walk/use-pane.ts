import type { lanternGame } from '@ld/little-fixing-core'
import { lanternGame as game } from '@ld/little-fixing-core'
import { useReducer } from 'react'

/** What is on the pane, and everything you have drawn since you sat down. Turning to another page of the folder never loses any of it. */
export interface Pane {
  lantern: lanternGame.Lantern
  /** The page of the folder it is, by its id: `yours-0` is the first you drew. */
  sheet: string
  drawn: readonly lanternGame.Lantern[]
}

type Change
  = | { turnTo: string, lantern: lanternGame.Lantern }
    | { lay: lanternGame.Thickness, on: number }

/** Drawing on something out of the folder makes it one of yours, and leaves the one in the folder alone. */
export function changePane(pane: Pane, change: Change): Pane {
  if ('turnTo' in change)
    return change.turnTo === pane.sheet ? pane : { ...pane, lantern: change.lantern, sheet: change.turnTo }
  const lantern = game.lay(pane.lantern, change.on, change.lay)
  if (lantern === pane.lantern)
    return pane
  const own = pane.drawn.findIndex((_, index) => pane.sheet === `yours-${index}`)
  return own === -1
    ? { lantern, sheet: `yours-${pane.drawn.length}`, drawn: [...pane.drawn, lantern] }
    : { ...pane, lantern, drawn: pane.drawn.with(own, lantern) }
}

/** `half` is one you were in the middle of when the game was shut. */
export function usePane(half: lanternGame.Lantern | null) {
  return useReducer(changePane, half, begun => begun ? { lantern: begun, sheet: 'yours-0', drawn: [begun] } : { lantern: game.EMPTY_PANE, sheet: 'empty', drawn: [] })
}
