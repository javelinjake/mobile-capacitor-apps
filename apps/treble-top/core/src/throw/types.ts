/** Where a finger was, in pixels on a board 390 wide, and when, in milliseconds. */
export interface TimedPoint { x: number, y: number, t: number }

export interface Flick {
  /** Pixels a millisecond. */
  speed: number
  /** Radians to the right of straight up. */
  angle: number
  /** How far the middle of it bows out from a straight line, in pixels for every 100. */
  bend: number
}
