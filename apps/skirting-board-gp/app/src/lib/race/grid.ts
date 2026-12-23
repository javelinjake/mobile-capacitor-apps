import type { Route, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { CarPose } from './cars'
import { loopDelta, offsetPoint, pointAt } from '@ld/skirting-board-gp-core'
import { bankAt } from './field'

/** One car in a race, as the rules have it: how many laps it has done, and which way round it goes. */
export interface RaceCar {
  route: Route
  /** Laps done, with the part of the lap it is on. */
  laps: number
}

/** Distance kept from the car in front in the same lane, bumper to bumper and a little more, metres. */
const GAP = 0.29
/** Metres between rows on the grid. */
const ROW = 0.3
/** How far back the second car of a row stands. */
const STAGGER = 0.12
/** How quickly a held-up car drops back, and makes the ground up again, metres a second. */
const HOLD_UP = 1.2
const CATCH_UP = 0.6
/** Lane changes, widths of the road a second. */
const SWERVE = 2.2

interface Lane { side: -1 | 1, across: number, lag: number }

/**
 * Where the four cars of a race are drawn. The rules say how far round each one is, and that is where it goes; this only
 * keeps them from driving through each other. A car that comes up behind another in its lane moves over when there is
 * room, and waits its turn when there is not. On the last lap nothing is held up, so what crosses the line first won.
 */
export class RaceGrid {
  private lanes: Lane[] = []

  constructor(private readonly track: TrackDimensions, cars: number) {
    this.reset(cars)
  }

  reset(cars: number) {
    this.lanes = Array.from({ length: cars }, (_, index) => ({ side: index % 2 ? 1 : -1, across: index % 2 ? 1 : -1, lag: 0 }))
  }

  /** `delta` is milliseconds since the last frame. `total` is the laps in the race. */
  place(cars: readonly RaceCar[], total: number, delta: number): CarPose[] {
    const seconds = Math.min(0.1, delta / 1000)
    // Rows of two behind the line; the stagger is worked off by the end of the race, so it never changes who wins.
    const distance = cars.map((car, index) => car.laps * car.route.length - (Math.floor(index / 2) * ROW + (index % 2) * STAGGER) * Math.max(0, 1 - car.laps / total))
    const order = cars.map((_, index) => index).sort((a, b) => distance[b]! - distance[a]!)
    const placed: number[] = []
    for (const index of order) {
      const car = cars[index]!
      const lane = this.lanes[index]!
      const free = total - car.laps < 0.35
      const near = (side: number, within: number) => placed.find((other) => {
        const ahead = this.gap(cars, distance, index, other)
        return this.lanes[other]!.side === side && ahead < within && ahead > -within
      })
      if (!free && near(lane.side, GAP * 1.7) !== undefined && near(-lane.side, GAP * 1.15) === undefined)
        lane.side = lane.side === 1 ? -1 : 1
      const blocker = free ? undefined : near(lane.side, GAP)
      const behind = blocker === undefined ? 0 : Math.max(0, GAP - this.gap(cars, distance, index, blocker))
      lane.lag = behind > lane.lag ? Math.min(behind, lane.lag + HOLD_UP * seconds) : Math.max(behind, lane.lag - CATCH_UP * seconds)
      const step = SWERVE * seconds
      lane.across += Math.max(-step, Math.min(step, lane.side - lane.across))
      placed.push(index)
    }
    return cars.map((car, index) => {
      const lane = this.lanes[index]!
      const travelled = distance[index]! - lane.lag
      const point = pointAt(car.route, travelled)
      const place = offsetPoint(point, lane.across * this.track.laneOffset)
      return { x: place.x, y: point.y, z: place.z, heading: point.heading, pitch: Math.atan(point.grade), bank: bankAt(point.curvature, this.track), travelled }
    })
  }

  /** Metres from where car `from` should be forward to where car `to` is drawn, round the lap. Cars on different ways round never meet. */
  private gap(cars: readonly RaceCar[], distance: readonly number[], from: number, to: number): number {
    const { route } = cars[from]!
    if (route !== cars[to]!.route)
      return Number.POSITIVE_INFINITY
    return loopDelta(distance[from]!, distance[to]! - this.lanes[to]!.lag, route.length)
  }
}
