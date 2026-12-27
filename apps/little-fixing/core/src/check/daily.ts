import type { Said } from './words'
import { COME_BACK, everDone, IN_THE_LID, OPENING, plateWords, puzzleWords, SHOWN_ONE, underThePuzzle } from '../story/daily'

/** Everything the puzzle tin ever says. */
export function inTheTin(): Said[] {
  const said = [...IN_THE_LID, ...Object.values(puzzleWords).flatMap(words => Object.values(words)), ...Object.values(plateWords), COME_BACK, SHOWN_ONE, OPENING, everDone(1), everDone(9999), ...(['silk', 'wood', 'glow'] as const).flatMap(finish => underThePuzzle({ finish, hasTin: true }))]
  return said.map(words => ({ from: 'the puzzle tin', words }))
}
