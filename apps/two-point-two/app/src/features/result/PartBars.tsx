import type { Parts } from '@ld/two-point-two-core'
import { JOBS } from '@ld/two-point-two-core'
import { Figure } from '@/components/Figure'
import { JOB_NAMES, timeWords } from '@/lib/words'

/** Bars are against this, unless a job took longer. Every screen of them then says the same thing. */
const FULL = 820

/** Where the time went, job by job. Purple is the quickest that job has ever been done. */
export function PartBars({ parts, bests }: { parts: Parts, bests?: Parts }) {
  const full = Math.max(FULL, ...Object.values(parts))
  return (
    <ul className="flex flex-col gap-2.5 rounded-box bg-white px-4 py-3.5">
      {JOBS.map((job, index) => {
        const isBest = bests !== undefined && parts[job] <= bests[job]
        return (
          <li key={job}>
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-[1.0625rem] font-semibold leading-tight">{JOB_NAMES[job]}</span>
              <span className="flex items-baseline gap-2">
                {isBest ? <span className="sr-only">Your best ever</span> : null}
                <Figure className={`text-[1.1875rem] ${isBest ? 'text-best' : ''}`}>{timeWords(parts[job])}</Figure>
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-[3px] bg-line">
              <div className={`bar-grow h-full rounded-[3px] ${isBest ? 'bg-best' : 'bg-tar'}`} style={{ width: `${parts[job] / full * 100}%`, animationDelay: `${index * 60}ms` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
