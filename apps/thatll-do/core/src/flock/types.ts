/** A round thing to go round. In field units. */
export interface Bush { x: number, y: number, r: number }

/** A wall or a stream right across the field, with at least one way through it. */
export interface Crossing {
  kind: 'wall' | 'stream'
  y: number
  /** Half its thickness. */
  half: number
  /** The ways through, left to right: gateways in a wall, bridges over a stream. */
  ways: [from: number, to: number][]
}

export interface Road {
  y: number
  /** Half its width. */
  half: number
  /** Seconds between one car leaving and the next setting off. */
  every: number
}

export interface Field {
  /** How much bigger than the smallest field it is. The camera pulls back by the same amount. */
  scale: number
  width: number
  height: number
  /** The wall the gate home is in. Safe is above it. */
  wallY: number
  gate: [from: number, to: number]
  /** Where sheep gather once they are home. */
  pen: { x: number, y: number }
  /** In a bigger field the dog runs, and frightens, from further away, or it would feel feeble. */
  reach: number
  bushes: Bush[]
  /** Nearest home first. */
  crossings: Crossing[]
  road: Road | null
}

export interface Dog { x: number, y: number, vx: number, vy: number }

export interface Car {
  /** The middle of the car. It is off the field at both ends of its trip. */
  x: number
  y: number
  /** 1 to the right, -1 to the left. */
  heading: 1 | -1
  isWaiting: boolean
  /** Seconds until it next beeps, while it waits. */
  untilBeep: number
  /** How many times it has beeped, so the screen can make the noise once for each. */
  beeps: number
}

/**
 * Every sheep in the field, as one list for each fact rather than one object for each sheep: it is quicker, and leaves
 * nothing to tidy up sixty times a second. `stepFlock` changes it in place.
 */
export interface Flock {
  count: number
  x: Float64Array
  y: Float64Array
  vx: Float64Array
  vy: Float64Array
  /** 0 calm, 1 terrified. */
  fright: Float64Array
  /** 1 once it is through the gate. */
  home: Uint8Array
  /** An index into `KINDS`. */
  kind: Uint8Array
  dog: Dog
  car: Car | null
  /** Seconds since it started. */
  seconds: number
}
