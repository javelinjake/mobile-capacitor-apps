import type { Printer, Save } from '@ld/little-fixing-core'
import { finishCalled, printsOn, told, village } from '@ld/little-fixing-core'
import { readyAt } from '@/lib/ready-at'
import { listOf } from '@/lib/several'
import { OnTheBed } from './OnTheBed'
import { nameOf } from './wanted'

/** What is on a printer that is busy, how far it has got, and when it will be done. */
export function Running({ save, kind, job }: { save: Save, kind: Printer['kind'], job: NonNullable<Printer['job']> }) {
  const items = printsOn(job).map(({ part }) => part)
  return (
    <div className="flex items-center gap-4">
      <OnTheBed kind={kind} job={job} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p>{told.printerRunning(job.plate ? `${items.length} things on one plate` : nameOf(village, job.part), job.left)[0]!.words}</p>
        <progress className="progress h-4 progress-primary" aria-label="How far it has got" max={job.takes} value={job.takes - job.left} />
        <p>{`In ${job.finish ? finishCalled(village, job.finish).name.toLowerCase() : job.plastic}. Ready at ${readyAt(save, job.left)}.`}</p>
        {job.plate ? <p className="text-sm">{`${listOf(village, items)}.`}</p> : null}
      </div>
    </div>
  )
}
