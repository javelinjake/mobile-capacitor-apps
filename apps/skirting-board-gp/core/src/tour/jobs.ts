import type { TourConfig } from './config'
import type { Job, TourState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { DEFAULT_TOUR, JOB_KINDS } from './config'

/** What a job reads: the economy counts taps and laps itself. */
interface Counting { seed: number, elapsed: number, taps: number, laps: number, tour: TourState }

function countOf(state: Counting, kind: Job['kind']): number {
  return kind === 'taps' || kind === 'laps' ? state[kind] : state.tour.counts[kind]
}

/** The next job for the board: never one of a kind that is up already. */
function nextJob(state: Counting): Job {
  const { open, serial } = state.tour.jobs
  const rng = createRng(hashSeed(state.seed, 'job', serial))
  const kind = rng.pick(JOB_KINDS.filter(each => open.every(job => job.kind !== each)))
  return { serial, kind, size: rng.weighted([4, 3, 2]) as Job['size'], from: countOf(state, kind) }
}

/**
 * Puts up every job that is due while there is room on the board. A job counts from when it went up. Returns the same
 * state when nothing is due.
 */
export function rollJobs<T extends Counting>(state: T, tour: TourConfig = DEFAULT_TOUR): T {
  let current = state
  while (current.tour.house > 0 && current.tour.jobs.open.length < tour.jobs.most && current.elapsed >= current.tour.jobs.at) {
    const { open, serial, at } = current.tour.jobs
    current = { ...current, tour: { ...current.tour, jobs: { open: [...open, nextJob(current)], serial: serial + 1, at: at + tour.jobs.everyMs } } }
  }
  return current
}

export interface JobProgress {
  job: Job
  done: number
  target: number
  cogs: number
  ready: boolean
}

/** The board, oldest job first. */
export function jobsNow(state: Counting, tour: TourConfig = DEFAULT_TOUR): JobProgress[] {
  return state.tour.jobs.open.map((job) => {
    const target = tour.jobs.targets[job.kind][job.size]
    const done = Math.min(target, countOf(state, job.kind) - job.from)
    return { job, done, target, cogs: tour.jobs.cogs[job.size], ready: done >= target }
  })
}

/** Milliseconds of racing until the next job goes up, or null while the board is full. */
export function nextJobMs(state: Counting, tour: TourConfig = DEFAULT_TOUR): number | null {
  const { open, at } = state.tour.jobs
  return open.length >= tour.jobs.most ? null : Math.max(0, at - state.elapsed)
}

export type ClaimResult<T> = { ok: true, state: T, cogs: number } | { ok: false, reason: 'gone' | 'unfinished' }

/** Takes a finished job off the board for its cogs. `serial` is the job the player was shown, so it is paid once. */
export function claimJob<T extends Counting>(state: T, serial: number, tour: TourConfig = DEFAULT_TOUR): ClaimResult<T> {
  const progress = jobsNow(state, tour).find(each => each.job.serial === serial)
  if (!progress)
    return { ok: false, reason: 'gone' }
  if (!progress.ready)
    return { ok: false, reason: 'unfinished' }
  const { jobs } = state.tour
  // The wait for the next job starts now if the board was full.
  const at = jobs.at <= state.elapsed ? state.elapsed + tour.jobs.everyMs : jobs.at
  return {
    ok: true,
    cogs: progress.cogs,
    state: { ...state, tour: { ...state.tour, cogs: state.tour.cogs + progress.cogs, jobs: { ...jobs, at, open: jobs.open.filter(job => job.serial !== serial) } } },
  }
}
