import type { Save } from '../rules/types'
import { isForJob } from '../rules/jobs'

export type JobState = 'held' | 'ready' | 'printing' | 'measured' | 'asked'

/** How far a job in the notebook has got. */
export function jobState(save: Save, id: string): JobState {
  if (save.carrying.some(isForJob(id)))
    return 'held'
  if (save.shelf.some(isForJob(id)))
    return 'ready'
  if (save.printers.some(({ job }) => job && isForJob(id)(job)))
    return 'printing'
  return save.measured.includes(id) ? 'measured' : 'asked'
}
