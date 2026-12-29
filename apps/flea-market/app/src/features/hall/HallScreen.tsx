import type { Job } from '@ld/flea-market-core'
import { inPounds, JOBS } from '@ld/flea-market-core'
import { HallFrame } from '@/components/hall/HallFrame'
import { TickIcon } from '@/components/icons'
import { JobBar } from '@/components/JobBar'
import { stillToGo, useMending, useNextJob } from '@/components/NextJob'
import { ShareHall } from '@/components/ShareHall'
import { useSave } from '@/lib/save/game'

const TO_COME = 3

interface HallScreenProps { onBack: () => void, onOpenDoors: () => void, onUnlock: () => void }

/** The hall and what is left to do to it. */
export function HallScreen({ onBack, onOpenDoors, onUnlock }: HallScreenProps) {
  const { pot, jobsDone, today } = useSave()
  const { mending, pay } = useMending(onOpenDoors)
  const next = useNextJob()
  // With everything done, it is a list of what you have done.
  const jobs = JOBS.slice(next ? Math.max(0, jobsDone - 1) : 0, jobsDone + TO_COME)

  function whyNot(): string {
    if (!next || next.isLocked)
      return ''
    if (next.short > 0)
      return `${stillToGo(next.short)}.`
    return today ? 'You’ve got enough. Pack up the stall first.' : ''
  }

  return (
    <HallFrame
      onBack={onBack}
      mending={mending}
      actions={next
        ? (
            <>
              {next.isLocked
                ? <button type="button" className="btn btn-primary btn-main w-full" onClick={onUnlock}>Mend the rest of it</button>
                : <button type="button" className="btn btn-primary btn-main w-full" disabled={!next.canPay} data-one-tap onClick={pay}>{`${next.job.name}, ${inPounds(next.job.cost)}`}</button>}
              <p className="mt-2 min-h-[1.4rem] text-center text-[1.0625rem] text-quiet">{whyNot()}</p>
            </>
          )
        : <ShareHall />}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="big-words text-[1.75rem]">The hall</h1>
        <p className="text-[1.125rem] font-bold tabular-nums text-quiet">{`${inPounds(pot)} put by`}</p>
      </div>
      <div className="mt-3 shrink-0"><JobBar jobsDone={jobsDone} /></div>
      <ol className="mt-1.5 flex flex-col divide-y-2 divide-soft-line">
        {jobs.map(job => <JobRow key={job.id} job={job} isDone={JOBS.indexOf(job) < jobsDone} isNext={job === next?.job} />)}
      </ol>
    </HallFrame>
  )
}

function JobRow({ job, isDone, isNext }: { job: Job, isDone: boolean, isNext: boolean }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <h2 className={`text-[1.1875rem] leading-tight ${isNext ? 'font-bold' : 'font-semibold'}`}>{job.name}</h2>
        <p className="mt-0.5 text-[1.0625rem] leading-tight text-quiet">{job.note}</p>
      </div>
      {isDone
        ? (
            <span className="text-teal">
              <TickIcon />
              <span className="only-said">Done</span>
            </span>
          )
        : <p className="text-[1.125rem] font-bold tabular-nums">{inPounds(job.cost)}</p>}
    </li>
  )
}
