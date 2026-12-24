import type { Go, Job, Parts, Stop } from '../rules/types'
import type { Hands, Lost, Save, Times } from './save'
import { GOOD_PLAYER_ADDS } from '../rules/numbers'
import { timeOf } from '../rules/play'
import { JOBS } from '../rules/types'
import { GOES_KEPT } from './save'

/** How a whole stop came out: five parts, or a wheel on its own. */
export type Ending = { parts: Parts, lost?: undefined } | { parts?: undefined, lost: Lost }

/** What came of a stop, once it is over. Undefined while it is still going, and for one that was only the end of a stop. */
export function endingOf(stop: Stop): Ending | undefined {
  if (stop.lost) {
    const { during, early, would, clicksLeft } = stop.lost
    return { lost: { during, early, would, clicksLeft } }
  }
  return timeOf(stop) === undefined || stop.jobs.length < JOBS.length ? undefined : { parts: stop.splits as Parts }
}

export const totalOf = (parts: Parts) => JOBS.reduce((sum, job) => sum + parts[job], 0)

export const handsOf = ({ settings }: Save): Hands => settings.oneFinger ? 'one' : 'three'

const quickest = (one: Parts | undefined, two: Parts): Parts => one ? Object.fromEntries(JOBS.map(job => [job, Math.min(one[job], two[job])])) as Parts : two

function addEnding(times: Times, { parts, lost }: Ending): Times {
  const time = parts ? totalOf(parts) : null
  const next = { ...times, recent: [...times.recent, time].slice(-GOES_KEPT), goes: times.goes + 1, lost: times.lost + (lost ? 1 : 0) }
  return parts ? { ...next, best: Math.min(times.best ?? Infinity, totalOf(parts)), bestParts: quickest(times.bestParts, parts) } : next
}

/** Remembers a stop, in practice or in the daily. */
export function rememberEnding(save: Save, hands: Hands, ending: Ending): Save {
  return { ...save, times: { ...save.times, [hands]: addEnding(save.times[hands], ending) } }
}

/** The middle one of the last goes that finished, which one bad go cannot move much. */
export function usualTime({ recent }: Times): number | undefined {
  const finished = recent.filter(time => time !== null).toSorted((one, two) => one - two)
  const middle = Math.floor(finished.length / 2)
  if (finished.length === 0)
    return undefined
  return finished.length % 2 === 1 ? finished[middle] : Math.round((finished[middle - 1]! + finished[middle]!) / 2)
}

/** The best of each job, added up. */
export const allBestParts = ({ bestParts }: Times) => bestParts && totalOf(bestParts)

/** Gaps smaller than this are not worth pointing at. */
const WORTH_SAYING = 30

/** Where the most time is still to be had: against their own best at each job, or a good player’s if they are all bests. */
export function slowestPart(parts: Parts, bests: Parts | undefined, go: Go): { job: Job, gap: number } | undefined {
  const machine: Parts = { jackUp: go.jackUp, nutOff: go.nutOff, swap: 2 * go.tyre, nutOn: go.nutOn, jackDown: go.jackDown }
  const biggest = (target: (job: Job) => number) => JOBS
    .map(job => ({ job, gap: parts[job] - target(job) }))
    .reduce((most, next) => next.gap > most.gap ? next : most)
  const own = bests && biggest(job => bests[job])
  if (own && own.gap >= WORTH_SAYING)
    return own
  const good = biggest(job => machine[job] + GOOD_PLAYER_ADDS[job])
  return good.gap >= WORTH_SAYING ? good : undefined
}
