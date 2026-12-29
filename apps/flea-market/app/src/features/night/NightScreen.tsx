import type { Night } from '@ld/flea-market-core'
import { countOf, inPounds, JOBS, keyOf, nameWithin, oneOf, personById, THINGS } from '@ld/flea-market-core'
import { HallFrame } from '@/components/hall/HallFrame'
import { JobBar } from '@/components/JobBar'
import { stillToGo, useMending, useNextJob } from '@/components/NextJob'
import { useSave } from '@/lib/save/game'

/** “8 sales, 2 walked off. Best was Pat, £70 for a mantel clock.” */
function sayDay({ sales, walked, best }: Night): string {
  const how = `${countOf(sales, 'sale')}, ${walked === 0 ? 'and nobody walked off' : `${walked} walked off`}.`
  const thing = best && THINGS.find(one => keyOf(one) === best.thing)
  return thing ? `${how} Best was ${nameWithin(personById(best.who))}, ${inPounds(best.price)} for ${oneOf(thing)}.` : how
}

interface NightScreenProps {
  night: Night
  onBack: () => void
  onOpenDoors: () => void
  /** The next job comes with the purchase. */
  onUnlock: () => void
  onTomorrow: () => void
}

/** The end of the day: what it made, and what that can mend. The hall is right there, so you see it done. */
export function NightScreen({ night, onBack, onOpenDoors, onUnlock, onTomorrow }: NightScreenProps) {
  const { pot, jobsDone } = useSave()
  const { mending, pay } = useMending(onOpenDoors)
  const next = useNextJob()

  return (
    <HallFrame
      onBack={onBack}
      mending={mending}
      actions={<button type="button" className={`btn w-full ${next?.canPay ? 'btn-neutral' : 'btn-primary btn-main'}`} onClick={onTomorrow}>Tomorrow</button>}
    >
      <h1 className="big-words text-[1.75rem]">{`Day ${night.day}, packed up`}</h1>
      <p className="mt-1.5 text-[1.125rem] leading-snug">{sayDay(night)}</p>
      <div className="mt-3.5 flex items-baseline justify-between gap-3">
        <h2 className="text-[1.25rem] font-bold">For the hall</h2>
        <p className="text-[1.375rem] font-bold tabular-nums">
          {inPounds(pot)}
          <span className="text-[1.0625rem] font-semibold text-quiet">{night.takings > 0 ? `, ${inPounds(night.takings)} of it today` : ''}</span>
        </p>
      </div>
      <div className="mt-2"><JobBar jobsDone={jobsDone} /></div>
      {next
        ? (
            <section aria-label="The next job" className="mt-3.5 flex items-center gap-3 rounded-2xl bg-base-200 p-3 pl-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-[1.1875rem] font-bold leading-tight">{next.job.name}</h3>
                <p className="mt-0.5 text-[1.0625rem] leading-tight text-quiet">{next.isLocked ? 'It comes with the rest of the hall' : next.canPay ? next.job.note : stillToGo(next.short)}</p>
              </div>
              {next.isLocked
                ? <button type="button" className="btn btn-primary shrink-0 px-4" onClick={onUnlock}>See the rest</button>
                : (
                    <button type="button" className="btn btn-primary min-w-[6rem] shrink-0 px-4" disabled={!next.canPay} data-one-tap onClick={pay}>
                      <span className="only-said">{`${next.job.name}, `}</span>
                      {inPounds(next.job.cost)}
                    </button>
                  )}
            </section>
          )
        : null}
      <p className="mt-2 text-[1.0625rem] text-quiet" role="status">{`${jobsDone} of ${JOBS.length} jobs done`}</p>
    </HallFrame>
  )
}
