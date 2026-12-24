import type { EconomyState } from '@ld/skirting-board-gp-core'
import { DEFAULT_TOUR, goldsHere, houseWon, PART_IDS, placeFor, racesHere } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { HOUSE_COUNT } from '@/lib/career/houses'
import { CentrePanel, Figures } from '@/lib/CentrePanel'
import { formatDuration } from '@/lib/game/display'
import { MedalIcon } from '@/lib/icons'

const { housesInYear } = DEFAULT_TOUR

const STORY: readonly { title: string, line: string, next: string }[] = [
  {
    title: 'Year one is won',
    line: 'Twelve houses, twelve sets of skirting boards. Dot says the van smells of batteries now, and that it suits you.',
    next: 'The houses are further away next year, and the floors are stranger.',
  },
  {
    title: 'Year two is won',
    line: 'People have started leaving the door open when they hear the van. Marlow has stopped asking about your motors and started copying them.',
    next: 'One more year. Every house has two things odd about it now.',
  },
  {
    title: 'You won the whole tour',
    line: 'Thirty-six houses in three years, and the last one was Dot\'s. "I taught you that corner," says Dot, and hands over the keys to the van.',
    next: 'The van goes wherever you like now. Nell next door wants another go.',
  },
]

/** A year of the tour is over: how it went. The third is the end of the game's story, and the game carries on after it. */
export function YearEnd({ economy, year, onClose }: { economy: EconomyState, year: number, onClose: () => void }) {
  const { tour } = economy
  const { title, line, next } = STORY[year - 1]!
  const races = racesHere(placeFor(1)).length * housesInYear
  // The last house of the year still has its medals in hand until the team moves on.
  const golds = [...tour.golds, ...(houseWon(economy) ? [goldsHere(economy)] : [])]
  const sum = golds.slice((year - 1) * housesInYear, year * housesInYear).reduce((total, each) => total + each, 0)
  return (
    <CentrePanel id="year-end" title={title} icon={<MedalIcon medal={3} className="size-14 shrink-0" />} action="Keep racing" onClose={onClose}>
      <p className="text-base leading-snug">{line}</p>
      <Figures
        figures={[
          ['Houses', `${formatNumber(Math.min(HOUSE_COUNT, year * housesInYear))} of ${formatNumber(HOUSE_COUNT)}`],
          ['Golds this year', `${formatNumber(sum)} of ${formatNumber(races)}`],
          ['Gadgets so far', `${formatNumber(Object.keys(tour.parts).length)} of ${formatNumber(PART_IDS.length)}`],
          ['Races so far', formatNumber(economy.races)],
          ['Laps so far', formatCompact(economy.laps)],
          ['Time so far', formatDuration(economy.elapsed)],
        ]}
      />
      <p className="text-sm leading-snug">{next}</p>
    </CentrePanel>
  )
}
