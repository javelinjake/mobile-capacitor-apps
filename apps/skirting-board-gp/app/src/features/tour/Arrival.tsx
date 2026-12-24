import type { EconomyState, MoveOnResult } from '@ld/skirting-board-gp-core'
import type { ReactNode } from 'react'
import { DEFAULT_TOUR, houseEntry, nextSlotAt, placeOf, slotsIn, yearOf } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { HOUSE_COUNT, houseWords } from '@/lib/career/houses'
import { PART_LABEL, partWords, ROAD_LABEL, RULE_LABEL, ruleWords } from '@/lib/career/tour-words'
import { placeLabel } from '@/lib/career/words'
import { CentrePanel } from '@/lib/CentrePanel'
import { CogIcon } from '@/lib/icons'

export type Reward = Extract<MoveOnResult, { ok: true }>['reward']

/** The team pulls up at the next house: who lives there, what is odd about it, and what leaving the last one won. */
export function Arrival({ economy, reward, onClose }: { economy: EconomyState, reward: Reward, onClose: () => void }) {
  const { house, balance } = placeOf(economy)
  const { name, driver, line } = houseWords(house)
  const { rules, road } = houseEntry(house)
  const { year } = yearOf(house)
  const again = house > HOUSE_COUNT
  const newSlot = house > 1 && slotsIn(house) > slotsIn(house - 1)
  return (
    <CentrePanel
      id="arrival"
      title={name}
      above={again ? `House ${formatNumber(house)}. Round again` : `House ${formatNumber(house)} of ${formatNumber(HOUSE_COUNT)}, year ${formatNumber(year)}`}
      action="Start racing"
      onClose={onClose}
    >
      <p className="text-base leading-snug">{line}</p>
      <ul className="flex flex-col gap-2 border-2 border-construction p-3 text-base leading-snug">
        {rules.map(rule => <Fact key={rule} label={RULE_LABEL[rule]}>{ruleWords(rule)}</Fact>)}
        <Fact label="On the floor">{ROAD_LABEL[road]}</Fact>
        <Fact label="Six rooms">{balance.tracks.map(track => placeLabel(track.id, house)).join(', ')}</Fact>
        <Fact label="To beat">{driver}</Fact>
      </ul>
      <div className="flex flex-col gap-1 border-2 border-primary p-3" data-testid="reward">
        {'part' in reward
          ? (
              <>
                <p className="text-lg font-bold leading-tight">{`New gadget: ${PART_LABEL[reward.part]}`}</p>
                <p className="text-sm leading-snug text-base-content/80">{`${partWords(reward.part, economy.tour.parts[reward.part] ?? 1)}. ${economy.tour.fitted.includes(reward.part) ? 'It is on the car.' : 'Choose what goes on the car before each race.'}`}</p>
              </>
            )
          : (
              <p className="flex items-center gap-2 text-lg font-bold leading-tight">
                <CogIcon />
                {`${formatNumber(reward.cogs)} cogs`}
              </p>
            )}
        {newSlot ? <p className="text-sm leading-snug">{`There is room for ${formatNumber(slotsIn(house))} gadgets on the car now.${nextSlotAt(house) ? '' : ' That is as many as it takes.'}`}</p> : null}
      </div>
      {house === 1
        ? <p className="text-sm leading-snug">{`Jobs go up on the board every ${formatNumber(DEFAULT_TOUR.jobs.everyMs / 3_600_000)} hours. They pay cogs, and cogs make gadgets better. The trophy at the top has both.`}</p>
        : <p className="text-sm leading-snug">{`${formatNumber(economy.blueprints)} blueprints: everything you earn here pays ${formatNumber(economy.blueprints * balance.moving.percent)}% more.`}</p>}
    </CentrePanel>
  )
}

function Fact({ label, children }: { label: string, children: ReactNode }) {
  return (
    <li>
      <span className="font-bold">{`${label}: `}</span>
      <span className="text-base-content/80">{children}</span>
    </li>
  )
}
