import type { Save } from '../rules/types'
import { isForJob, platesWith } from '../rules/jobs'
import { printing } from '../rules/printers'

/** `laid` is on a plate you have laid out, that no printer has got to yet. */
export type JobState = 'held' | 'ready' | 'printing' | 'laid' | 'measured' | 'asked'

/** How far a job in the notebook has got. */
export function jobState(save: Save, id: string): JobState {
  if (save.carrying.some(isForJob(id)))
    return 'held'
  if (save.shelf.some(isForJob(id)))
    return 'ready'
  if (printing(save).some(isForJob(id)))
    return 'printing'
  if (platesWith(save, id) > 0)
    return 'laid'
  return save.measured.includes(id) ? 'measured' : 'asked'
}
