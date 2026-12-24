import type { RaceDayResult } from './use-race-day'
import { houseOfRace, placeFor } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useEffect, useRef } from 'react'
import { adviceFor, formatGap, formatRaceTime } from '@/lib/career/advice'
import { houseWords } from '@/lib/career/houses'
import { raceLabel } from '@/lib/career/tour-words'
import { BODY_LABEL, MEDAL_LABEL, PAINT_LABEL, perkWords, PLACE_LABEL, placeLabel } from '@/lib/career/words'
import { MedalIcon } from '@/lib/icons'
import { rivalNames } from '@/lib/roster'

/**
 * How a race went, over the running house: the place, the time and the gap, where it was won or lost, and the one thing
 * to change. The prize is already in hand before this shows.
 */
export function ResultPanel({ result, onAgain, onContinue }: { result: RaceDayResult, onAgain: () => void, onContinue: () => void }) {
  const { outcome, race, prize, cogs, perk, opened, house, looks, gadget } = result
  const { medal, place } = outcome
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])

  const at = houseOfRace(race.id)
  const { balance, career } = placeFor(at)
  const advice = adviceFor(career, outcome, gadget)
  const won = perk && perkWords(balance, perk)
  const [quickest] = rivalNames(at)
  const paid = [prize > 0 ? `${formatCompact(prize)} coins` : null, cogs > 0 ? `${formatNumber(cogs)} ${cogs === 1 ? 'cog' : 'cogs'}` : null].filter(Boolean).join(' and ')
  const forCar = [...looks.bodies.map(body => BODY_LABEL[body]), ...looks.paints.map(paint => PAINT_LABEL[paint])].join(', ')
  return (
    <section className="absolute inset-x-3 top-1/2 z-20 max-h-[calc(100%-var(--safe-top)-var(--safe-bottom)-1rem)] -translate-y-1/2 overflow-y-auto" aria-labelledby="result-title" data-testid="race-result">
      <div className="sb-panel flex flex-col gap-3 bg-base-100 p-4">
        <div className="flex items-center gap-3">
          {medal ? <MedalIcon medal={medal} className="size-14 shrink-0" /> : null}
          <div className="min-w-0">
            <h2 ref={title} id="result-title" tabIndex={-1} className="text-3xl font-bold leading-none outline-none">{medal ? `${PLACE_LABEL[place - 1]}, ${MEDAL_LABEL[medal].toLowerCase()}` : `${PLACE_LABEL[place - 1]}, no medal`}</h2>
            <p className="mt-1 truncate text-sm text-base-content/80">{raceLabel(race)}</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          <Figure label="Your time" value={formatRaceTime(outcome.ms)} />
          <Figure label={place === 1 ? `Ahead of ${quickest}` : `Behind ${quickest}`} value={formatGap(outcome.gapMs)} />
        </dl>
        <p className="text-base leading-snug">{`${place === 1 ? 'Won' : 'Lost'} mostly in sector ${formatNumber(outcome.sector + 1)} of the lap.${advice ? ` ${advice}` : ''}`}</p>
        {paid || won || house || forCar
          ? (
              <div className="flex flex-col gap-2 border-2 border-primary p-3">
                {house ? <p className="text-2xl font-bold leading-tight" data-testid="house-won">{`${houseWords(house).name} is won`}</p> : null}
                {paid ? <p className="text-lg font-bold leading-tight" data-testid="prize">{`Prize: ${paid}`}</p> : null}
                {won
                  ? (
                      <div data-testid="perk">
                        <p className="text-lg font-bold leading-tight">{won.label}</p>
                        <p className="text-sm leading-snug text-base-content/80">{`${won.detail}.`}</p>
                      </div>
                    )
                  : null}
                {forCar ? <p className="text-sm leading-snug">{`New for your car: ${forCar}.`}</p> : null}
                {opened ? <p className="text-sm leading-snug">{`Next: ${placeLabel(opened, at)}. Earn the coins and move in.`}</p> : null}
              </div>
            )
          : null}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-outline min-h-12 text-lg" onClick={onAgain}>Race again</button>
          <button type="button" className="btn btn-primary sb-clip min-h-12 text-lg" onClick={onContinue}>Continue</button>
        </div>
      </div>
    </section>
  )
}

function Figure({ label, value }: { label: string, value: string }) {
  return (
    <div className="border border-keyline/60 p-2">
      <dt className="text-xs text-base-content/70">{label}</dt>
      <dd className="sb-num text-xl">{value}</dd>
    </div>
  )
}
