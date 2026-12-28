import type { Tile } from '@ld/little-fixing-core'
import type { Feet } from '../../../crowd'
import type { Moment } from '../../types'
import type { CableCar } from '@/game/cable-car'
import { cocoaLeft, rooms, TILE } from '@ld/little-fixing-core'
import { CAR, CLIMB, DOCK } from '../../../art/villages/great-wobbling/layout'
import { TIPS } from '../../../art/villages/great-wobbling/machinery'

/** Where the cable car is, the middle of its floor, how much more there is to see beyond the deck from up there, and the feet of whoever is in it. All in art pixels. */
export interface InTheCar { car: NonNullable<Moment['car']>, middle: Tile, aside: number, you: Feet, morwenna: Feet | null }

/** How far you can go from the middle of it, and where Morwenna stands, out of your way. */
const REACH = 13
const DRIVES = { x: 0, up: 5 }
/** The mountain goes on past the edge of the deck. Sideways, that keeps the car out from under the buttons. */
const BEYOND = 40
/** In front of the back of the car, and behind the front of it. */
const BETWEEN = DOCK.feet - 0.3
/** Looks of the car from level to right over. */
const LOOKS = 3

const ease = (share: number) => share * share * (3 - 2 * share)
const feetOn = ({ x, y }: Tile): Tile => ({ x: x * TILE + TILE / 2, y: (y + 1) * TILE })

/** Null when it is at the dock with nobody in. */
export function inTheCar(trip: CableCar['trip']): InTheCar | null {
  if (!trip)
    return null
  const { ride: { way, along, tilt }, aboard, across, isDriven } = trip
  // It leaves slowly, and it does not hurry at the end either.
  const up = ease(way === 'up' ? along : 1 - along)
  const car = { x: Math.round(CLIMB.x * up), y: Math.round(CLIMB.y * up), tilt, cocoa: cocoaLeft(trip.ride) }
  const tips = Math.round(tilt * LOOKS) * TIPS
  /** On the floor of it, so far from the middle, on the slope. */
  const floor = (from: number, back: number): Feet => ({
    x: DOCK.x + car.x + Math.round(from),
    y: DOCK.feet + car.y - CAR.floor - back + Math.round(tips * from / (CAR.width / 2)),
    depth: BETWEEN,
  })
  const landing = feetOn(rooms['great-wobbling'].entrances['off-the-cable-car']!.at)
  const dock = feetOn(rooms['great-wobbling'].spots.dock!.at)
  const between = (from: Tile, to: Feet): Feet => aboard === 1 ? to : { x: Math.round(from.x + (to.x - from.x) * aboard), y: Math.round(from.y + (to.y - from.y) * aboard), depth: aboard > 0.5 ? BETWEEN : undefined }
  return {
    car,
    aside: Math.round(BEYOND * aboard),
    you: between(landing, floor(across * REACH, 0)),
    middle: between(landing, { x: DOCK.x + car.x, y: DOCK.feet + car.y - CAR.floor }),
    morwenna: isDriven ? between(dock, floor(DRIVES.x, DRIVES.up)) : null,
  }
}
