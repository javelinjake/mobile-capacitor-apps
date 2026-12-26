import type { BrokenAt } from '../icons/breaks'
import type { Draw } from './shape'

/** What one of the twelve is drawn from. Everything in it is the size of its box in `core/src/games/things`. */
export interface Bits {
  /** The shell it is all in, which is still there at the end. 100 wide and 80 high. */
  base: Draw
  /** By the piece’s id. */
  pieces: Record<string, Draw>
  /** For one that looks different once it is off and lying down: how big it is then. */
  laid?: Record<string, { width: number, height: number, draw: Draw }>
  /** The bit that failed, as it was when it was new, and where it went: that much of the way along it, from 0 to 1. */
  failed: { draw: Draw, at: number, goes: BrokenAt['goes'] }
}
