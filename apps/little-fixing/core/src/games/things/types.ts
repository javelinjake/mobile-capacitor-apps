import type { BreakId } from '../breaks'

/**
 * One broken thing, seen from above, as a list of what lies on what. Where each bit lies is all there is to the puzzle: a
 * bit comes away when nothing is on top of it. So what you see is what is so, and `check` takes every one of them to bits
 * in every order there is.
 */

/** Across, down, how wide and how high, on a picture 100 wide and 80 high. */
export type Box = readonly [x: number, y: number, width: number, height: number]

/** How it comes away, and what it sounds like: a screw turns, a panel slides, a clip pops, and a spring says so. */
export type Kind = 'screw' | 'panel' | 'clip' | 'spring' | 'wire' | 'gear' | 'bit' | 'water' | 'bee'

export interface Piece {
  id: string
  kind: Kind
  /** To go in a sentence: "the cover". */
  name: string
  at: Box
  /** What is said as it comes away. One that takes two goes has two of these, and only the last one has it off. */
  says: readonly string[]
  /** How far along it is after the first of two goes. */
  slides?: readonly [across: number, down: number]
  /** What else has to be off before each go, where nothing on top of it is what keeps it: a clip behind it, or a spanner you have not found. */
  needs?: readonly (readonly string[])[]
  /** What is said when that is all that keeps it. */
  stuck?: string
  /** This one comes with it, whichever of the two you pull. */
  with?: string
}

/** The bit in the middle that let the rest of it down. It is under everything, and is last out. */
export interface Failed {
  name: string
  at: Box
  how: BreakId
  /** What had been going on, for when you have worked out which kind of break it is. */
  why: string
}

export interface Thing {
  id: string
  /** To go in a sentence: "the toaster". */
  name: string
  /** Written on the note that is stuck to it, after PLEASE TAKE. */
  note: string
  /** What is different about this one, for whoever makes the next. No two have the same. */
  trick: string
  /** The drawing you keep, by its id in `save.designs`, and what it is of: "a toast rack". */
  design: string
  makes: string
  /** From the top down. */
  pieces: readonly Piece[]
  failed: Failed
}
