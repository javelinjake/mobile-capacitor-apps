import type { EconomyState, Place, Race } from '@ld/skirting-board-gp-core'
import { goldsHere, goldsIn, houseEntry, isRaceOpen, isTourRace, placeOf, racesHere, ROOM_IDS, roomsReached } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link } from 'react-router'
import { HOUSE_COUNT, houseWords } from '@/lib/career/houses'
import { raceLabel, ROAD_LABEL, RULE_LABEL, ruleWords } from '@/lib/career/tour-words'
import { MEDAL_LABEL, placeLabel } from '@/lib/career/words'
import { MedalIcon } from '@/lib/icons'

/** The races that can be run now, by room and the newest room first. On tour, the season's are under them. */
export function RacesTab({ economy }: { economy: EconomyState }) {
  const place = placeOf(economy)
  const { house, balance } = place
  const races = racesHere(place)
  const rooms = roomsReached(economy, balance).reverse()
  if (rooms.length === 0)
    return <p className="text-base">Build the hallway to run your first race.</p>
  return (
    <>
      {house > 0
        ? <HouseCard economy={economy} house={house} races={races.length} />
        : <p className="text-base">{`${formatNumber(goldsIn(economy, races))} of ${formatNumber(races.length)} golds. The best medal in each race counts, and you can run them as often as you like.`}</p>}
      {rooms.map(room => <Room key={room} economy={economy} place={place} name={placeLabel(room, house)} races={races.filter(race => race.room === room)} />)}
      {house > 0 ? <OldRaces economy={economy} place={place} /> : null}
    </>
  )
}

/** The house the team is in: what it pays, what is on its floors, and how much of it is won. */
function HouseCard({ economy, house, races }: { economy: EconomyState, house: number, races: number }) {
  const { name, driver } = houseWords(house)
  const { rules, road } = houseEntry(house)
  return (
    <section aria-label={name} className="flex flex-col gap-1 border-2 border-keyline p-3 text-base leading-snug" data-testid="house-card">
      <p className="text-sm text-base-content/80">{`House ${formatNumber(house)}${house <= HOUSE_COUNT ? ` of ${formatNumber(HOUSE_COUNT)}` : ''}`}</p>
      <h3 className="text-2xl font-bold leading-none">{name}</h3>
      {rules.map(rule => (
        <p key={rule}>
          <span className="font-bold">{`${RULE_LABEL[rule]}: `}</span>
          <span className="text-base-content/80">{`${ruleWords(rule)}.`}</span>
        </p>
      ))}
      <p className="text-base-content/80">{`${ROAD_LABEL[road]}. ${driver} is the one to beat.`}</p>
      <p>{`${formatNumber(goldsHere(economy))} of ${formatNumber(races)} golds.`}</p>
    </section>
  )
}

/** The season's races, still there for the medals: folded away, because the tour's are the ones to run. */
function OldRaces({ economy, place }: { economy: EconomyState, place: Place }) {
  const [open, setOpen] = useState(false)
  const races = place.career.races.filter(race => !isTourRace(race.id))
  return (
    <section aria-label="The season's races" className="flex flex-col gap-2">
      <button type="button" className="btn btn-outline min-h-12 text-lg" aria-expanded={open} onClick={() => setOpen(!open)}>
        {`The season's races, ${formatNumber(goldsIn(economy, races))} of ${formatNumber(races.length)} golds`}
      </button>
      {open
        ? (
            <>
              <p className="text-sm leading-snug text-base-content/80">Run at home, for the medals alone. Golds here still win shapes for your car.</p>
              {ROOM_IDS.map(room => <Room key={room} economy={economy} place={place} name={placeLabel(room, 0)} races={races.filter(race => race.room === room)} />)}
            </>
          )
        : null}
    </section>
  )
}

function Room({ economy, place: { balance, career }, name, races }: { economy: EconomyState, place: Place, name: string, races: readonly Race[] }) {
  return (
    <section aria-label={name}>
      <h3 className="text-lg font-bold">{name}</h3>
      <ul className="mt-1 flex flex-col gap-1">
        {races.filter(race => isRaceOpen(economy, balance, career, race.id)).map((race) => {
          const medal = economy.medals[race.id] ?? null
          return (
            <li key={race.id}>
              <Link to={`/race/${race.id}`} replace data-press className="flex min-h-12 items-center gap-3 border-2 border-construction px-3 py-1" data-testid={`race-${race.id}`}>
                <MedalIcon medal={medal} className="size-7 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-lg font-bold leading-none -my-0.5 py-0.5">{raceLabel(race)}</span>
                <span className="text-sm text-base-content/80">{medal ? MEDAL_LABEL[medal] : `Level ${formatNumber(race.level)}`}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
