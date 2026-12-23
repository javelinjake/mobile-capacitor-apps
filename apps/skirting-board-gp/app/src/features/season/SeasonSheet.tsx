import type { EconomyState } from '@ld/skirting-board-gp-core'
import { SegmentedControl } from '@ld/mobile-ui'
import { goldCount, isRaceOpen, racesIn, roomsReached, roomsWon } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link } from 'react-router'
import { MEDAL_LABEL, RACE_LABEL, ROOM_LABEL } from '@/lib/career/words'
import { BALANCE, CAREER } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { MedalIcon } from '@/lib/icons'
import { CarTab } from './CarTab'
import { HouseTab } from './HouseTab'

type Tab = 'races' | 'car' | 'house'

const TABS: { value: Tab, label: string }[] = [
  { value: 'races', label: 'Races' },
  { value: 'car', label: 'My car' },
  { value: 'house', label: 'House' },
]

/** The season so far: every race open to run, the player's car, and what the medals have done for the house. */
export function SeasonSheet() {
  const { save, status } = useGame()
  const [tab, setTab] = useState<Tab>('races')
  if (status !== 'ready')
    return null
  const { economy } = save
  // The car and the house have nothing in them until something has been won.
  const started = roomsWon(economy) > 0
  return (
    <div className="flex flex-col gap-4 pb-[var(--safe-bottom)]">
      {started ? <SegmentedControl label="Season" variant="blocks" options={TABS} value={tab} onChange={value => setTab(value as Tab)} /> : null}
      {tab === 'races' || !started ? <RacesTab economy={economy} /> : tab === 'car' ? <CarTab economy={economy} /> : <HouseTab economy={economy} />}
    </div>
  )
}

/** The rooms reached, the newest first, with the races that can be run now. */
function RacesTab({ economy }: { economy: EconomyState }) {
  const rooms = roomsReached(economy, BALANCE).reverse()
  if (rooms.length === 0)
    return <p className="text-base">Build the hallway to run your first race.</p>
  return (
    <>
      <p className="text-base">{`${formatNumber(goldCount(economy))} of ${formatNumber(CAREER.races.length)} golds. The best medal in each race counts, and you can run them as often as you like.`}</p>
      {rooms.map(room => (
        <section key={room} aria-label={ROOM_LABEL[room]}>
          <h3 className="text-lg font-bold">{ROOM_LABEL[room]}</h3>
          <ul className="mt-1 flex flex-col gap-1">
            {racesIn(CAREER, room).filter(race => isRaceOpen(economy, BALANCE, CAREER, race.id)).map((race) => {
              const medal = economy.medals[race.id] ?? null
              return (
                <li key={race.id}>
                  <Link to={`/race/${race.id}`} replace data-press className="flex min-h-12 items-center gap-3 border-2 border-construction px-3 py-1" data-testid={`race-${race.id}`}>
                    <MedalIcon medal={medal} className="size-7 shrink-0" />
                    <span className="min-w-0 flex-1 truncate text-lg font-bold leading-none -my-0.5 py-0.5">{RACE_LABEL[race.id]}</span>
                    <span className="text-sm text-base-content/80">{medal ? MEDAL_LABEL[medal] : `Level ${formatNumber(race.level)}`}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
