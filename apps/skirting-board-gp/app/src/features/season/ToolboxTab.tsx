import type { EconomyState, FittedPart, JobProgress } from '@ld/skirting-board-gp-core'
import { DEFAULT_TOUR, jobsNow, MAX_PART_LEVEL, nextJobMs, PART_IDS, partPrice, partsOf, placeOf } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { houseWords } from '@/lib/career/houses'
import { jobWords, PART_LABEL, partWords } from '@/lib/career/tour-words'
import { haptics } from '@/lib/feedback'
import { formatDuration } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { CogIcon } from '@/lib/icons'
import { keepPlaces } from '@/lib/places'
import { playSound } from '@/lib/sounds'

/** A button that cannot be pressed yet. What it pays or costs is still there to be read. */
const WAITING = 'btn-outline disabled:border-construction disabled:bg-transparent disabled:text-base-content/80'

/** The jobs board has a row for every job there can be, so taking one down moves nothing. */
const ROWS = Array.from({ length: DEFAULT_TOUR.jobs.most }, (_, row) => row)

/** The jobs that pay cogs, and the gadgets cogs make better. */
export function ToolboxTab({ economy }: { economy: EconomyState }) {
  const jobs = jobsNow(economy)
  const wait = nextJobMs(economy)
  const [before, setPlaces] = useState<(number | null)[]>(() => ROWS.map(() => null))
  const places = keepPlaces(before, jobs.map(({ job }) => job.serial))
  if (places.some((serial, index) => serial !== before[index]))
    setPlaces(places)
  const parts = partsOf(economy)
  const { house } = placeOf(economy)
  const coming = PART_IDS[house]
  return (
    <>
      <p className="flex items-center gap-2 text-lg font-bold" data-testid="cogs">
        <CogIcon className="size-6 text-medal-silver" />
        {`${formatNumber(economy.tour.cogs)} ${economy.tour.cogs === 1 ? 'cog' : 'cogs'}`}
      </p>
      <section aria-label="Jobs">
        <h3 className="text-lg font-bold">Jobs</h3>
        <ul className="mt-1 flex flex-col gap-1">
          {ROWS.map((row) => {
            const job = jobs.find(each => each.job.serial === places[row])
            return job
              ? <JobRow key={`job-${job.job.serial}`} progress={job} />
              : (
                  <li key={`free-${row}`} className="flex h-20 items-center justify-center border-2 border-dashed border-construction px-3 text-center text-sm text-base-content/80">
                    {row === places.indexOf(null) && wait !== null ? `Next job in ${formatDuration(Math.max(60_000, wait))}` : 'Another one after that'}
                  </li>
                )
          })}
        </ul>
      </section>
      <section aria-label="Gadgets">
        <h3 className="text-lg font-bold">Gadgets</h3>
        <p className="text-sm leading-snug text-base-content/80">Choose what goes on the car before each race. Silver and gold medals pay cogs too.</p>
        <ul className="mt-1 flex flex-col gap-1">
          {parts.map(part => <GadgetRow key={part.id} part={part} cogs={economy.tour.cogs} fitted={economy.tour.fitted.includes(part.id)} />)}
        </ul>
        {coming ? <p className="mt-1 text-sm text-base-content/80">{`Next: ${PART_LABEL[coming]}, when you leave ${houseWords(house).name}.`}</p> : <p className="mt-1 text-sm text-base-content/80">Every gadget is yours.</p>}
      </section>
    </>
  )
}

function JobRow({ progress: { job, done, target, cogs, ready } }: { progress: JobProgress }) {
  const label = jobWords(job.kind, target)
  return (
    <li className={`flex h-20 items-center gap-3 border-2 px-3 ${ready ? 'border-primary bg-base-300' : 'border-construction'}`} data-testid="job">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-bold leading-none -my-0.5 py-0.5">{label}</span>
        <span className="mt-2 flex items-center gap-2">
          <span className="relative h-2 flex-1 bg-base-300" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={done}>
            <span className={`absolute inset-y-0 left-0 ${ready ? 'bg-secondary' : 'bg-info'}`} style={{ width: `${done / target * 100}%` }} />
          </span>
          <span className="sb-num text-sm">{`${formatCompact(done)}/${formatCompact(target)}`}</span>
        </span>
      </span>
      <button
        type="button"
        className={`btn min-h-12 w-20 shrink-0 gap-1 px-1 text-lg ${ready ? 'btn-primary' : WAITING}`}
        disabled={!ready}
        aria-label={ready ? `Take ${formatNumber(cogs)} cogs for: ${label}` : `${label}. Pays ${formatNumber(cogs)} cogs`}
        onClick={() => {
          if (!game.claimJob(job.serial).ok)
            return
          playSound('buy')
          haptics.buzz('success')
        }}
      >
        <CogIcon className="size-5" />
        <span className="sb-num text-base">{`+${formatNumber(cogs)}`}</span>
      </button>
    </li>
  )
}

function GadgetRow({ part: { id, level }, cogs, fitted }: { part: FittedPart, cogs: number, fitted: boolean }) {
  const price = partPrice(level)
  const enough = price !== null && cogs >= price
  return (
    <li className="flex items-center gap-3 border-2 border-construction px-3 py-2" data-testid={`gadget-${id}`}>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-lg font-bold leading-none -my-0.5 py-0.5">{PART_LABEL[id]}</span>
          <span className="shrink-0 text-sm text-base-content/80">{`Level ${formatNumber(level)}`}</span>
        </span>
        <span className="mt-1 block text-sm leading-snug text-base-content/80">{`${partWords(id, level)}.${fitted ? ' On the car.' : ''}`}</span>
        <span className="mt-1 grid h-1.5 grid-cols-5 gap-1" aria-hidden="true">
          {Array.from({ length: MAX_PART_LEVEL }, (_, index) => <span key={index} className={index < level ? 'bg-medal-gold' : 'bg-base-300'} />)}
        </span>
      </span>
      {price === null
        ? <span className="w-20 shrink-0 text-center text-sm text-base-content/80">Best there is</span>
        : (
            <button
              type="button"
              className={`btn min-h-12 w-20 shrink-0 gap-1 px-1 ${enough ? 'btn-primary' : WAITING}`}
              disabled={!enough}
              aria-label={`Make the ${PART_LABEL[id].toLowerCase()} level ${formatNumber(level + 1)} for ${formatNumber(price)} cogs`}
              onClick={() => {
                if (!game.improvePart(id, level).ok)
                  return
                playSound('build')
                haptics.buzz('success')
              }}
            >
              <CogIcon className="size-5" />
              <span className="sb-num text-base">{formatNumber(price)}</span>
            </button>
          )}
    </li>
  )
}
