import type { JobId } from '@ld/flea-market-core'
import { JOBS } from '@ld/flea-market-core'

/** One piece of the hall’s picture. `isNew` is only there while a job that has just been paid for comes in over the old one. */
export interface Layer { file: string, isNew: boolean }

/** From the back to the front. A job is drawn before and after; the rest are there only once, or only until, a job is done. */
const PLAN: readonly (string | { job: JobId } | { once: JobId, file: string } | { until: JobId, file: string } | 'people')[] = [
  'base',
  { job: 'floor' },
  { job: 'roof' },
  { job: 'gallery' },
  { job: 'window' },
  { job: 'clock' },
  { job: 'lights' },
  { once: 'lights', file: 'lights-beams' },
  'stall-yours',
  { job: 'awning' },
  { job: 'stalls' },
  { once: 'window', file: 'window-light' },
  { job: 'tea-bar' },
  { until: 'roof', file: 'bucket' },
  { job: 'sweep' },
  { job: 'doors' },
  'people',
  { until: 'lights', file: 'gloom' },
  { once: 'lights', file: 'warmth' },
  { job: 'sign' },
]

/** Where everybody stands: in front of the stalls, but under the light. */
export const PEOPLE = 'people'

/** What to draw with this many jobs done. `mending` is one that has just been done, so the old one is still under it. */
export function layersFor(jobsDone: number, mending: JobId | null = null): Layer[] {
  const isDone = (id: JobId) => JOBS.findIndex(job => job.id === id) < jobsDone
  return PLAN.flatMap((part): Layer[] => {
    if (typeof part === 'string')
      return [{ file: part, isNew: false }]
    if ('job' in part) {
      if (!isDone(part.job))
        return [{ file: `${part.job}-before`, isNew: false }]
      const after = { file: `${part.job}-after`, isNew: part.job === mending }
      return part.job === mending ? [{ file: `${part.job}-before`, isNew: false }, after] : [after]
    }
    if ('once' in part)
      return isDone(part.once) ? [{ file: part.file, isNew: part.once === mending }] : []
    return isDone(part.until) ? [] : [{ file: part.file, isNew: false }]
  })
}
