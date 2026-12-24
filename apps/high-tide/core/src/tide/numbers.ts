/** The beach is a grid of squares, 39 across and 62 down, each 10 units wide. The sea is at the top. */
export const ACROSS = 39
export const DOWN = 62
export const SQUARE = 10
export const WIDE = ACROSS * SQUARE
export const LONG = DOWN * SQUARE

/** Rows of sea at the top. Nothing is built there. */
export const SEA = 13

/**
 * How water and sand behave, on every beach at once. Change a beach's waves before changing one of these: they move all
 * eighty beaches, and the tests in `beaches.spec.ts` say which ones broke.
 */
export const WATER = {
  /** Seconds in a step. Always the same, however fast the screen draws. */
  step: 1 / 60,
  pull: 190,
  /** Speed kept from one step to the next, so a wave runs up the slope before it drains back. */
  keep: 0.991,
  /** How much of a wall moving water takes in a second, and how much standing water does. */
  wear: 0.13,
  slump: 0.16,
  /** What the sand drinks in a step. */
  dry: 0.0006,
  /** Water kept in a step by the squares at the sides and the back. The rest leaves the beach. */
  edge: 0.6,
  /** The row the beach starts at. A test can have a box with no sea. */
  shore: SEA,
}

export type Water = typeof WATER

export const SAND = {
  wallHeight: 1.15,
  channelDepth: 1.0,
  /** A scoop is about 40 units wide and at most 70 long. */
  reach: 17,
  longest: 70,
}

/**
 * A wave every 150 steps, 60 of them pushing in, after a pause of 40. The last one gets time to drain. `secondPush` is
 * where a double wave's second half starts, and `quickApart` is how close waves come on a night tide.
 */
export const WAVES = { first: 40, apart: 150, push: 60, after: 120, secondPush: 75, quickApart: 100 }

export const SCOOPS = 10
