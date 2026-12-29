import type { Save } from '@ld/flea-market-core'
import { inPounds, JOBS, needsUnlock, nextJob } from '@ld/flea-market-core'
import { HallFrame } from '@/components/hall/HallFrame'
import { JobBar } from '@/components/JobBar'
import { useSave } from '@/lib/save/game'

/** What there is to do next, in a line. On the first morning it is what the game is. */
function whatIsNext(save: Save): string {
  const { day, today, pot, jobsDone, openedOn } = save
  const job = nextJob(save)
  if (day === 1 && !today && !save.night)
    return 'Sell what’s in the van, argue about the price, and mend the hall with what you make.'
  if (!job)
    return `${inPounds(pot)} put by. The doors have been open since day ${openedOn ?? day}.`
  if (needsUnlock(save))
    return `${inPounds(pot)} put by. The next job comes with the rest of the hall.`
  return pot >= job.cost ? `${inPounds(pot)} put by. That’s enough to do ${jobsDone === 0 ? 'the first job' : 'the next job'}.` : `${inPounds(pot)} put by. ${job.name} costs ${inPounds(job.cost)}.`
}

interface HomeScreenProps { onOpen: () => void, onHall: () => void, onNotebook: () => void, onSundays: () => void, onFound: () => void, onSettings: () => void }

export function HomeScreen({ onOpen, onHall, onNotebook, onSundays, onFound, onSettings }: HomeScreenProps) {
  const save = useSave()
  const { day, jobsDone, today, night } = save

  return (
    <HallFrame
      actions={(
        <>
          <button type="button" className="btn btn-primary btn-main w-full" onClick={onOpen}>{today ? 'Back to the stall' : night ? 'Carry on' : 'Open the stall'}</button>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            <button type="button" className="btn btn-neutral px-1 text-[1.125rem]" onClick={onHall}>The hall</button>
            <button type="button" className="btn btn-neutral px-1 text-[1.125rem]" onClick={onNotebook}>Notebook</button>
            <button type="button" className="btn btn-neutral px-1 text-[1.125rem]" onClick={onSundays}>Sundays</button>
          </div>
          <div className="mt-1.5 flex justify-between">
            <button type="button" className="btn btn-ghost btn-words" onClick={onFound}>Everything found</button>
            <button type="button" className="btn btn-ghost btn-words" onClick={onSettings}>Settings</button>
          </div>
        </>
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="big-words text-[2rem]">
          <span className="only-said">Flea Market. </span>
          {`Day ${day}`}
        </h1>
        <p className="text-[1.0625rem] font-semibold text-quiet">{`${jobsDone} of ${JOBS.length} jobs done`}</p>
      </div>
      <div className="mt-3"><JobBar jobsDone={jobsDone} /></div>
      <p className="mt-3 min-h-[2.9rem] text-[1.125rem] leading-snug">{whatIsNext(save)}</p>
    </HallFrame>
  )
}
