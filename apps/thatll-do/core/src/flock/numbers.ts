/**
 * Every number the flock moves by. Tuning is done here and nowhere else. The first block is the tested prototype's,
 * unchanged; distances are in field units, where a phone is 390 across at the smallest field.
 */
export const FLOCK = {
  /** Sheep move away from the dog inside this distance, gently. */
  fear: 92,
  /** And hard inside this one. */
  panic: 40,
  /** How far a sheep looks for its neighbours. Also the size of the squares it looks in. */
  near: 26,
  /** Closer than this and they push apart. */
  personal: 13.5,
  /** A frightened sheep's speed, in units a second. */
  top: 74,
  /** The dog's speed, and how quickly it can change direction. */
  dogTop: 175,
  dogTurn: 620,
  /** How far off a moving sheep can see an open gate, and how much it wants to go through. */
  gateSee: 215,
  gatePull: 270,
  /** The share of its neighbours' fright a sheep takes on. */
  passOn: 0.94,
} as const

/** What lies round the edges and in the way. New since the prototype, except the first four. */
export const GROUND = {
  /** Half the thickness of a wall. */
  wall: 8,
  /** Sheep keep this far off the hedges, so the dog can always get behind them. */
  hedge: 30,
  /** How far inside the hedge a sheep, and the dog, are always kept. */
  sheepEdge: 8,
  dogEdge: 8,
  /** The dog stops this far short of the wall the gate is in. It stays on its own side. */
  dogWall: 14,
  /** Half the width of a stream, before the field is scaled. */
  stream: 15,
  /** How far off a bush the dog stops, and where a sheep starts to turn away from it. */
  dogBush: 10,
  sheepBush: 9,
} as const

/** The car on the road. It never touches a sheep: it stops, beeps and waits. */
export const CAR = {
  length: 58,
  width: 27,
  /** Units a second. */
  speed: 120,
  /** It stops for anything on the road this far in front of it. */
  sees: 58,
  /** Sheep this close to it get out of the way. */
  fear: 46,
  /** Seconds between beeps while it waits. */
  beepEvery: 1.4,
} as const

/** The three kinds of sheep, in the order `Flock.kind` numbers them. */
export const KINDS = [
  { name: 'ewe', fear: 1, top: 1, lead: 1 },
  { name: 'lamb', fear: 1.15, top: 1.2, lead: 0.4 },
  { name: 'ram', fear: 0.6, top: 0.85, lead: 6 },
] as const

export const EWE = 0
export const LAMB = 1
export const RAM = 2

/** One step of the game, in seconds. */
export const STEP = 1 / 60
