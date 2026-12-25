import type { Printer, Save } from '@ld/little-fixing-core'
import { copyKey, finishCalled, told, village } from '@ld/little-fixing-core'
import { Icon } from '@/components/Icon'
import { nameOf } from './wanted'
import { readyAt } from './words'

/** What is on a printer that is busy, and when it will be done. */
export function Running({ save, job }: { save: Save, job: NonNullable<Printer['job']> }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <Icon id={copyKey({ item: job.part, finish: job.finish })} times={4} />
        <p>{told.printerRunning(nameOf(village, job.part), job.left)[0]!.words}</p>
      </div>
      <progress className="progress h-4 progress-primary" aria-label="How far it has got" max={job.takes} value={job.takes - job.left} />
      <p>{`In ${job.finish ? finishCalled(village, job.finish).name.toLowerCase() : job.plastic}. Ready at ${readyAt(save, job.left)}.`}</p>
    </>
  )
}
