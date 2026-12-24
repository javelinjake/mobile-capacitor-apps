import type { EconomyState } from '@ld/skirting-board-gp-core'
import { SegmentedControl } from '@ld/mobile-ui'
import { roomsWon } from '@ld/skirting-board-gp-core'
import { useState } from 'react'
import { useGame } from '@/lib/game/use-game'
import { CarTab } from './CarTab'
import { HouseTab } from './HouseTab'
import { RacesTab } from './RacesTab'
import { ToolboxTab } from './ToolboxTab'

type Tab = 'races' | 'toolbox' | 'car' | 'house'

const AT_HOME: { value: Tab, label: string }[] = [
  { value: 'races', label: 'Races' },
  { value: 'car', label: 'My car' },
  { value: 'house', label: 'House' },
]
const ON_TOUR: { value: Tab, label: string }[] = [
  { value: 'races', label: 'Races' },
  { value: 'toolbox', label: 'Tools' },
  { value: 'car', label: 'Car' },
  { value: 'house', label: 'Tour' },
]

const SHOWN: Record<Tab, (props: { economy: EconomyState }) => React.ReactNode> = { races: RacesTab, toolbox: ToolboxTab, car: CarTab, house: HouseTab }

/** The season so far, then the tour: every race open to run, the jobs and gadgets, the player's car, and what is won. */
export function SeasonSheet() {
  const { save, status } = useGame()
  const [tab, setTab] = useState<Tab>('races')
  if (status !== 'ready')
    return null
  const { economy } = save
  const touring = economy.tour.house > 0
  // The car and the house have nothing in them until something has been won.
  const started = roomsWon(economy) > 0
  const Shown = started ? SHOWN[tab] : RacesTab
  return (
    <div className="flex flex-col gap-4 pb-[var(--safe-bottom)]">
      {started ? <SegmentedControl label={touring ? 'Tour' : 'Season'} variant="blocks" options={touring ? ON_TOUR : AT_HOME} value={tab} onChange={value => setTab(value as Tab)} /> : null}
      <Shown economy={economy} />
    </div>
  )
}
