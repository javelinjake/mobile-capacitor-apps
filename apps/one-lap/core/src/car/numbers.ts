import type { Pace } from '../types'

export interface CarNumbers {
  /** Units a second. Higher makes corners arrive sooner, not just laps shorter. */
  top: number
  /** How quickly speed comes back after a slow corner. */
  push: number
  /** Radians a second. Higher feels twitchy. */
  turn: number
  /** Lower means longer slides. */
  grip: number
  /** What a slide costs. */
  slip: number
  /** How much power and grip is left off the track: the price of a mistake. */
  sand: number
  /** How fast the wheels follow a thumb. */
  steerIn: number
  /** Already rolling as it crosses the line. */
  start: number
}

/** The game runs at this rate whatever the screen does. */
export const STEPS_A_SECOND = 120

/** Half the width of the tarmac. */
export const HALF_WIDTH = 21
/** Further past the edge than this is lost: the car goes back to where it left. */
export const LOST_BEYOND = 46
/** How fast it is going when it is put back. */
export const PUT_BACK_SPEED = 40

const NORMAL: CarNumbers = { top: 235, push: 150, turn: 3.1, grip: 7.2, slip: 0.62, sand: 0.45, steerIn: 9, start: 90 }

/** Changing any of these changes every lap ever driven: old laps would no longer replay to the time they were given. */
export const CARS: Record<Pace, CarNumbers> = {
  normal: NORMAL,
  slower: { ...NORMAL, top: NORMAL.top * 0.75, push: NORMAL.push * 0.75 },
}
