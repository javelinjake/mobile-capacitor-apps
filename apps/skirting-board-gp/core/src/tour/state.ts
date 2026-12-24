import type { CountId, JobKind } from './config'
import type { PartId } from './parts'

/** A job on the board: do something so many times, for cogs. */
export interface Job {
  /** Counts up over the whole save, so a claim names exactly the job the player was shown. */
  serial: number
  kind: JobKind
  /** 0 small, 1 middling, 2 big. */
  size: 0 | 1 | 2
  /** What the count stood at when it was put up. */
  from: number
}

export interface TourState {
  /** The house the team is in, from 1. 0 is the first house, before the tour. */
  house: number
  /** Gold medals won in each house left behind, in order. As long as the number of houses won. */
  golds: number[]
  /** Spare cogs to spend on race parts. */
  cogs: number
  /** The level of each race part the player has. */
  parts: Partial<Record<PartId, number>>
  /** The parts on the car, no more than there are slots. */
  fitted: PartId[]
  /** Things done on tour, for the jobs that count them. */
  counts: Record<CountId, number>
  jobs: {
    open: Job[]
    /** The number of the next job. */
    serial: number
    /** `elapsed` at which the next one is put up. */
    at: number
  }
}

export function newTour(): TourState {
  return {
    house: 0,
    golds: [],
    cogs: 0,
    parts: {},
    fitted: [],
    counts: { caught: 0, bought: 0, turbos: 0, medals: 0, golds: 0, speed: 0, control: 0, range: 0 },
    jobs: { open: [], serial: 0, at: 0 },
  }
}

/** Adds one to each of `ids`. Nothing is counted before the tour, when there are no jobs. */
export function counted<T extends { tour: TourState }>(state: T, ...ids: CountId[]): T {
  if (state.tour.house === 0 || ids.length === 0)
    return state
  const counts = { ...state.tour.counts }
  for (const id of ids)
    counts[id]++
  return { ...state, tour: { ...state.tour, counts } }
}
