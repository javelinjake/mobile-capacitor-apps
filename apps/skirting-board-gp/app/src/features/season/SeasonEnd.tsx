import type { EconomyState } from '@ld/skirting-board-gp-core'
import { goldsIn, placeFor } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { HOUSE_COUNT } from '@/lib/career/houses'
import { CentrePanel, Figures } from '@/lib/CentrePanel'
import { formatDuration } from '@/lib/game/display'
import { MedalIcon } from '@/lib/icons'
import { RIVALS } from '@/lib/roster'

/** The end of the season, once the House cup has a medal: how it went, and what comes after it. */
export function SeasonEnd({ economy, onClose }: { economy: EconomyState, onClose: () => void }) {
  const cup = economy.medals['cup-1'] ?? 1
  const [dot, marlow, pip] = RIVALS
  const { races } = placeFor(0).career
  return (
    <CentrePanel id="season-end" title={cup === 3 ? 'The House cup is yours' : 'A medal in the House cup'} icon={<MedalIcon medal={cup} className="size-14 shrink-0" />} action="Keep racing" onClose={onClose}>
      <p className="text-base leading-snug">{`One toy car under a bed, and now every room in the house. ${marlow.name} asked who does your motors, ${pip.name} wants a lift home, and ${dot.name} has bought a van.`}</p>
      <Figures
        figures={[
          ['Time so far', formatDuration(economy.elapsed)],
          ['Laps so far', formatCompact(economy.laps)],
          ['Races so far', formatNumber(economy.races)],
          ['Golds', `${formatNumber(goldsIn(economy, races))} of ${formatNumber(races.length)}`],
          ['Taps so far', formatCompact(economy.taps)],
          ['House moves', formatNumber(economy.moves)],
        ]}
      />
      {economy.tour.house === 0
        ? <p className="text-sm leading-snug">{`${dot.name} knows ${formatNumber(HOUSE_COUNT)} other houses with a track in them. Three years of racing, whenever you are ready to go.`}</p>
        : null}
    </CentrePanel>
  )
}
