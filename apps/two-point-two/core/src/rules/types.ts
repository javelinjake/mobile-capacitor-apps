/** The five jobs, in order. The parts of a time are named after them. */
export const JOBS = ['jackUp', 'nutOff', 'swap', 'nutOn', 'jackDown'] as const
export type Job = typeof JOBS[number]
export type Parts = Record<Job, number>

/** What the machine does this go. The two nut times and the wait change each time. */
export interface Go {
  /** From “Box, box” to the car standing still. */
  stopsAfter: number
  jackUp: number
  nutOff: number
  /** One tyre, off or on. */
  tyre: number
  nutOn: number
  jackDown: number
}

export type Pad = 'jack' | 'gun' | 'tyre'

/** One thing a finger did. The time is the touch’s own, from the moment the car stopped. Before that it is negative. */
export interface Touch {
  pad: Pad
  kind: 'down' | 'up' | 'swipe'
  at: number
}

/** The jack dropped with the wheel loose. */
export interface LostWheel {
  at: number
  /** What was being done. */
  during: 'nutOff' | 'swap' | 'nutOn'
  /** How much longer the jack was needed, with nothing wasted. */
  early: number
  /** The time it would have been, let go on the green. */
  would: number
  /** Clicks the nut still had to go. */
  clicksLeft: number
}

export interface StopOptions {
  /** The jobs to do. All five, unless only the end is being practised. */
  jobs?: readonly Job[]
  /** The slow practice: a dropped jack waits to be held again instead of losing the wheel. */
  isForgiving?: boolean
}

/** A pit stop part way through. Every time in it is in whole thousandths from the car stopping. */
export interface Stop {
  go: Go
  jobs: readonly Job[]
  isForgiving: boolean
  /** What needs doing now, and `away` once the car has gone. */
  job: Job | 'away'
  /** When this job became the one to do. */
  startedAt: number
  /** The time of the last touch. */
  at: number
  /** Nothing lifts before this: 0, or half a second for a pad pressed too soon. */
  clearAt: number
  /** Since when the left pad has been held. */
  jackSince: number | null
  /** When the car got right up in the air, if it is. */
  upAt: number | null
  /** When the left pad was let go with the nut green. */
  droppedAt: number | null
  /** Since when the gun has been held. */
  gunSince: number | null
  gunOffAt: number
  /** How long the gun has already spent on this nut, before this hold. */
  turned: number
  /** Swipes that count: the old tyre off, then the new one on. */
  swipes: readonly number[]
  oldOffSince: number | null
  newOnSince: number | null
  /** The last time the tyre was swiped with the nut still done up. */
  refusedAt: number | null
  splits: Partial<Parts>
  lost?: LostWheel
}
