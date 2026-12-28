/** What a thumb is doing: left, nothing, right. */
export type Steer = -1 | 0 | 1

/** Whole numbers, about 6 apart, going round to the start again. */
export type Point = readonly [x: number, y: number]

/** What anything that drives needs to know about a track. */
export interface Loop {
  readonly points: readonly Point[]
}

/** What a track is called by: the day it belongs to, `2026-12-24` in the UK, or its place in a cup, `village-3`. */
export type TrackId = string

/** A track, as it is saved and sent. */
export interface Track extends Loop {
  id: TrackId
  name: string
  /** The quick robot's laps of it. Star times are worked out from them, and the pace car drives them slowed down. */
  quick: QuickLaps
}

/** When the steering changed, and to what. This is all a phone ever sends about a lap. */
export type SteerChange = readonly [step: number, steer: Steer]

/** The ordinary car, or the one at three-quarter speed. Each has its own table. */
export type Pace = 'normal' | 'slower'

/** A lap's time and the steering that gives it. */
export interface QuickLap {
  steps: number
  changes: readonly SteerChange[]
}

export type QuickLaps = Readonly<Record<Pace, QuickLap>>

export interface Car {
  x: number
  y: number
  /** Which way the nose points, as a unit vector. */
  hx: number
  hy: number
  vx: number
  vy: number
  /** Where the wheels are, -1 to 1. They follow the thumb. */
  steer: number
  /** The nearest point of the track. */
  at: number
  /** How many points it has gone, which may be fewer than none for a car facing the wrong way. */
  far: number
  /** How far from the middle of the track. */
  off: number
  /** Sideways speed: how much it is sliding. */
  slide: number
  /** Steps driven. 120 to a second. */
  t: number
  isOnSand: boolean
  isDone: boolean
}
