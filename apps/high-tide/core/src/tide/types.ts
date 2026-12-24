/** One drag of the finger. Places are in units: the beach is 390 across and 620 down, whatever the size of the screen. */
export interface Scoop {
  /** Digs a channel, or piles up a wall. */
  dig: boolean
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Round { x: number, y: number, r: number }

/** A rise in the ground, or a dip when `h` is negative. */
export interface Lump extends Round { h: number }

/** Where a river comes up out of the sand. `flow` is how much deeper it makes its squares each second. */
export interface Spring extends Round { flow: number }

/** Everything about a beach before anybody touches it. */
export interface BeachPlan {
  /** Its name in saves, links and counts. Never change one that has been played. */
  id: string
  name: string
  /** Shown before the first scoop: the one thing to know about this beach. */
  tip: string
  /** Height gained for each square away from the sea. 0.035 is usual. */
  slope: number
  castle: Round
  /** A second castle. The one with less left is the one that counts. */
  otherCastle?: Round
  /** How high each wave pushes, in order. */
  waves: readonly number[]
  lumps?: readonly Lump[]
  rocks?: readonly Round[]
  springs?: readonly Spring[]
  /** 0.45 makes the waves bigger on the right, and -0.45 on the left. */
  lean?: number
  /** Every wave comes twice, the second right behind the first. */
  isDouble?: true
  /** The waves come closer together. */
  isQuick?: true
  /** Drawn by moonlight. Changes nothing about the water. */
  isNight?: true
  /** Fewer than the usual ten. */
  scoops?: number
}

export interface Beach extends BeachPlan {
  /** Scoops for the third star, found by the solver. */
  best: number
}

/** What a castle has left, out of 100, and the squares it stands on. */
export interface Standing { castle: Round, squares: readonly number[], left: number }

/** A tide on its way in. Changed in place, a sixtieth of a second at a time, because there are thousands of squares. */
export interface Tide {
  readonly beach: BeachPlan
  /** Height of the ground with nothing built on it. */
  readonly ground: Float64Array
  readonly rock: Uint8Array
  /** How far the player has raised (or dug) each square. Walls wear down, so it changes. */
  readonly sand: Float64Array
  /** Depth of water on each square. */
  readonly water: Float64Array
  /** Water moving to the square on the right, and to the one below. Negative is the other way. */
  readonly right: Float64Array
  readonly down: Float64Array
  readonly springs: readonly { squares: readonly number[], flow: number }[]
  readonly castles: Standing[]
  /** The castle's strength, 100 to 0. With two castles, the weaker one's. */
  left: number
  step: number
  /** The wave that is coming in, from 1. 0 before the first. */
  wave: number
  isOver: boolean
}
