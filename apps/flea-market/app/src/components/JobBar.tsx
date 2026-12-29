import { JOBS } from '@ld/flea-market-core'

/** Twelve jobs, and how many of them are done. The words beside it say the same. */
export function JobBar({ jobsDone }: { jobsDone: number }) {
  return (
    <div aria-hidden="true" className="flex gap-1">
      {JOBS.map((job, place) => <span key={job.id} className={`h-3 flex-1 rounded-full transition-colors duration-500 ${place < jobsDone ? 'bg-teal' : 'bg-take'}`} />)}
    </div>
  )
}
