import type { Printer, Save } from '@ld/little-fixing-core'
import { finishCalled, told, village } from '@ld/little-fixing-core'
import { OnTheBed } from './OnTheBed'
import { nameOf } from './wanted'
import { readyAt } from './words'

/** What is on a printer that is busy, how far it has got, and when it will be done. */
export function Running({ save, kind, job }: { save: Save, kind: Printer['kind'], job: NonNullable<Printer['job']> }) {
  return (
    <div className="flex items-center gap-4">
      <OnTheBed kind={kind} job={job} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p>{told.printerRunning(nameOf(village, job.part), job.left)[0]!.words}</p>
        <progress className="progress h-4 progress-primary" aria-label="How far it has got" max={job.takes} value={job.takes - job.left} />
        <p>{`In ${job.finish ? finishCalled(village, job.finish).name.toLowerCase() : job.plastic}. Ready at ${readyAt(save, job.left)}.`}</p>
      </div>
    </div>
  )
}
