import { STEPS_A_SECOND } from './numbers'

/**
 * A moment some seconds after another. Computers cannot store a tenth exactly, so adding 0.1 over and over drifts, and
 * 0.4 + 1.5 is not quite 1.9. Counting whole tenths keeps every moment in the game exact, so they can be compared.
 */
export function laterBy(second: number, seconds: number): number {
  return Math.round((second + seconds) * STEPS_A_SECOND) / STEPS_A_SECOND
}
