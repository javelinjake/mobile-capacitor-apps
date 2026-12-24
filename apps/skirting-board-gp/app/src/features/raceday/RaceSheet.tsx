import type { Medal, Place, Plan, Race, SetupId } from '@ld/skirting-board-gp-core'
import type { ReactNode } from 'react'
import type { Choice } from '@/lib/career/words'
import { cogsNow, findRace, fittedParts, houseOfRace, isRaceOpen, isTourRace, placeOf, plansFor, prizeNow, routeOf, SETUP_IDS, teamLevel } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { forecast, formatGap, makeupOf } from '@/lib/career/advice'
import { DECISION, MEDAL_LABEL, PLACE_LABEL, placeLabel, SETUP } from '@/lib/career/words'
import { useGame } from '@/lib/game/use-game'
import { useHouse } from '@/lib/house-context'
import { CogIcon, MedalIcon } from '@/lib/icons'
import { GadgetPicker } from './GadgetPicker'

const PLACES: readonly Medal[] = [3, 2, 1]
/** Parts of the lap named in the list; the rest are too small to plan for. */
const MAKEUP_ROWS = 4

/** Race day: what the race is, what it pays, and the choices that decide it. */
export function RaceSheet() {
  const { raceId } = useParams()
  const { save, status } = useGame()
  if (status !== 'ready')
    return null
  const place = placeOf(save.economy)
  const race = findRace(place.career, raceId ?? '')
  if (!race || !isRaceOpen(save.economy, place.balance, place.career, race.id))
    return <Navigate to="/" replace />
  return <RacePlanner key={race.id} place={place} race={race} />
}

function RacePlanner({ place, race }: { place: Place, race: Race }) {
  const { career } = place
  const { economy } = useGame().save
  const { startRace } = useHouse()
  const [plan, setPlan] = useState<Plan>(() => firstPlan(place, race, economy.plans[race.id]))
  const parts = fittedParts(economy)
  const level = teamLevel(economy)
  const decision = DECISION[race.room]
  const options = career.options[race.room]
  const { stops, pushMs } = forecast(career, race.id, { ...plan, parts }, level)
  const metres = routeOf(race, false).length * race.laps
  const short = Math.max(0, race.level - level)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base">{`${placeLabel(race.layout, houseOfRace(race.id))}. ${formatNumber(race.laps)} laps, ${formatNumber(Math.round(metres))} metres. The first three win a medal.`}</p>

      <Prizes place={place} race={race} />

      <section aria-label="The lap">
        <h3 className="text-lg font-bold">The lap</h3>
        <ul className="mt-1 flex flex-col gap-1">
          {makeupOf(career, race).slice(0, MAKEUP_ROWS).map(part => (
            <li key={part.cause} className="grid grid-cols-[6rem_1fr_2.75rem] items-center gap-2 text-base">
              <span>{part.label}</span>
              <span className="h-2 bg-base-300" aria-hidden="true"><span className="block h-full bg-info" style={{ width: `${part.percent}%` }} /></span>
              <span className="sb-num text-right text-sm">{`${part.percent}%`}</span>
            </li>
          ))}
        </ul>
      </section>

      <Choices
        title="Set-up"
        choices={SETUP_IDS.map(id => ({ id, ...SETUP[id] }))}
        value={plan.setup}
        onChange={setup => setPlan({ ...plan, setup: setup as SetupId })}
      />
      {options.length > 0
        ? (
            <Choices
              title={decision.title}
              choices={options.map(({ id }) => ({ id, ...decision.options[id]! }))}
              value={plan.option!}
              onChange={option => setPlan({ ...plan, option })}
            />
          )
        : null}

      <GadgetPicker economy={economy} career={career} race={race} plan={plan} />

      <section aria-label="Your team" className="flex flex-col gap-1 border-2 border-construction p-3">
        <Fact label="Your team" value={`Level ${formatNumber(level)}`} />
        <Fact label="This race is for" value={`Level ${formatNumber(race.level)}`} />
        <Fact label="Battery changes" value={stops === 0 ? 'None' : formatNumber(stops)} />
        <Fact label="Tapping can save" value={formatGap(pushMs)} />
        {short > 0
          ? <p className="text-sm leading-snug text-accent">{`${formatNumber(short)} ${short === 1 ? 'level' : 'levels'} short. Any part you buy makes the car quicker, or race now: losing costs nothing.`}</p>
          : null}
      </section>

      <div className="sticky -bottom-4 -mx-4 -mb-4 flex flex-col gap-1 border-t-2 border-base-300 bg-base-100 px-4 pb-[calc(var(--safe-bottom)+0.75rem)] pt-3">
        <button type="button" className="btn btn-primary sb-clip min-h-14 text-xl font-bold" data-testid="start-race" onClick={() => startRace(race.id, { ...plan, parts })}>Start race</button>
        <Link to="/season" replace className="flex min-h-11 items-center justify-center text-base underline">All races</Link>
      </div>
    </div>
  )
}

/** The plan raced with last time, or the first set-up with the room's first answer. */
function firstPlan({ career }: Place, race: Race, last: Plan | undefined): Plan {
  const plans = plansFor(career, race)
  return plans.find(each => each.setup === last?.setup && each.option === last.option) ?? plans[0]!
}

function Prizes({ place, race }: { place: Place, race: Race }) {
  const { economy } = useGame().save
  const had = economy.medals[race.id] ?? 0
  // A race of the season run again on tour is for the medal alone.
  const pays = isTourRace(race.id) || place.house === 0
  return (
    <ul className="grid grid-cols-3 gap-2" aria-label="Prizes">
      {PLACES.map((medal, index) => (
        <li key={medal} className={`flex flex-col items-center gap-0.5 border-2 px-1 py-2 text-center ${had >= medal ? 'border-primary' : 'border-construction'}`}>
          <MedalIcon medal={medal} className="size-8" />
          <span className="text-sm">{`${PLACE_LABEL[index]}, ${MEDAL_LABEL[medal].toLowerCase()}`}</span>
          <span className="sb-num text-sm">{had >= medal ? 'Won' : pays ? formatCompact(prizeNow(economy, place.balance, race, medal)) : 'Medal'}</span>
          {isTourRace(race.id) ? <Cogs count={cogsNow(economy, race.id, medal)} /> : null}
        </li>
      ))}
    </ul>
  )
}

/** Cogs a medal pays, in a place kept for them whether there are any or not. */
function Cogs({ count }: { count: number }) {
  return (
    <span className="flex h-5 items-center gap-1 text-sm">
      {count > 0
        ? (
            <>
              <CogIcon className="size-4 text-medal-silver" />
              <span className="sb-num" aria-label={`${count} cogs`}>{`+${count}`}</span>
            </>
          )
        : null}
    </span>
  )
}

/** One of a few cards, each saying what it does: a radio group. */
function Choices({ title, choices, value, onChange }: { title: string, choices: (Choice & { id: string })[], value: string, onChange: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="text-lg font-bold">{title}</legend>
      <div className="mt-1 flex flex-col gap-2">
        {choices.map(({ id, label, detail }) => {
          const chosen = id === value
          return (
            // `relative` keeps the hidden radio inside its card: outside it, choosing one scrolled the whole screen.
            <label key={id} className={`relative flex min-h-14 cursor-pointer items-center gap-3 border-2 px-3 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-keyline ${chosen ? 'border-primary bg-base-300' : 'border-construction'}`}>
              <input type="radio" name={title} value={id} checked={chosen} onChange={() => onChange(id)} className="sr-only" />
              <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${chosen ? 'border-primary' : 'border-construction'}`} aria-hidden="true">
                {chosen ? <span className="size-2.5 rounded-full bg-primary" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-tight">{label}</span>
                <span className="block text-sm leading-snug text-base-content/80">{detail}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function Fact({ label, value }: { label: ReactNode, value: ReactNode }) {
  return (
    <p className="flex items-baseline justify-between gap-2 text-base">
      <span className="text-base-content/80">{label}</span>
      <span className="sb-num text-sm">{value}</span>
    </p>
  )
}
