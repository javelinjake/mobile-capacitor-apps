import type { Save } from '../rules/types'
import type { Activity } from './activities'
import type { Spot } from './walks'

/** One thing to do away from the printers, and what doing it changes. */
export interface Errand {
  /** What it counts as time spent on. */
  on?: Activity
  at: Spot
  /** Real seconds, once you are standing there. */
  seconds: number
  act: (save: Save) => Save
  /** The part that goes in. */
  fits?: string
  /** It gets something mended, and is not only for the money. */
  isRepair?: true
}

/** How fast anybody reads. */
export const LETTERS_A_SECOND = 15
