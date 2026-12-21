import type { ReplayFamily, ReplayVariation } from '@ld/pixel-pitch-core'
import type { Finish, XY, XYZ } from './moves'

// What one authored sequence says: only what makes it that play. `sequences.ts` builds the rest (defenders who track
// their man, a supporting run, a cover defender) and turns it into a scene. Positions are metres from the centre of
// the goal: across (+ to the right of the keeper) and down the pitch. Times are seconds.

export type Key = [time: number, across: number, down: number]

export interface Spec {
  finish: Finish
  label: string
  /** The passer's run, ending where they pass (or where they stand, at a set piece). */
  passer: Key[]
  /** The shooter's run: the touch, the carry and the shot. */
  shooter: Key[]
  pass: number
  receive: number
  shoot: number
  /** How long the ball is in the air from the shot. */
  flight: number
  /** Where the shot ends. A blocked shot ends at the blocker, wherever this says. */
  target: XYZ
  bend: number
  /** A set piece: the ball waits here until the shot. */
  still?: XY
  /** A first contact between pass and shot: the keeper, the post or a defender. */
  via?: { at: number, point: XYZ }
  loft?: number
  lift?: number
  meet?: number
  out?: number
  up?: number
  wrongWay?: boolean
  /** A free-kick wall: three defenders side by side here, instead of marking. */
  wall?: XY
  /** Where everyone else stands at a set piece (runs 2 to 5), instead of running. */
  crowd?: XY[]
  /** The defender who blocks (run 2), instead of the one marking the shooter. */
  blocker?: Key[]
  /** An own goal: the shooter's run is a defender's, and an attacker chases him. */
  own?: boolean
}

export type SpecBook = Partial<Record<ReplayFamily, Record<ReplayVariation, Spec>>>

export const k = (t: number, x: number, y: number): Key => [t, x, y]
