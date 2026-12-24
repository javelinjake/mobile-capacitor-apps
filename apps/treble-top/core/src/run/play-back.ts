import type { Point } from '../board/types'
import type { MatId } from '../mats/types'
import type { Game } from './game'
import type { Shelf } from './run'
import { newGame, pickMat, stepUp, throwInto } from './game'

/** A whole run, as little as will do: where the darts landed, and which mats were taken. */
export interface RunRecord {
  darts: readonly Point[]
  mats: readonly MatId[]
}

export const recordOf = (game: Game): RunRecord => ({ darts: game.darts, mats: game.run.mats })

/**
 * Plays a run again from its record. Null if it could not have happened: a mat that was never offered, or darts thrown
 * after it was over. It cannot tell where a dart really landed, only what it was worth there.
 */
export function playBack(seed: number, shelf: Shelf, { darts, mats }: RunRecord): Game | null {
  let game = newGame(seed, shelf)
  let picked = 0
  for (const dart of darts) {
    game = stepUp(game)
    const thrown = throwInto(game, dart)
    if (!thrown)
      return null
    game = thrown.game
    const mat = mats[picked]
    if (game.stage === 'picking' && mat !== undefined) {
      const next = pickMat(game, mat)
      if (next === game)
        return null
      game = next
      picked++
    }
  }
  return picked === mats.length ? game : null
}
