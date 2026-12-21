import type { GameView } from './session'
import { useSyncExternalStore } from 'react'
import { game } from './game'

/** The game as the screen sees it, updated at most four times a second. */
export function useGame(): GameView {
  return useSyncExternalStore(game.subscribe, game.getView, game.getView)
}
