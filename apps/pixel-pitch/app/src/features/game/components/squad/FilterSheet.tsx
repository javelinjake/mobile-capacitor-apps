import type { Position, Rarity } from '@ld/pixel-pitch-core'
import type { SquadFilters } from '../../lib/squad'
import { BottomSheet } from '@ld/mobile-ui'
import { RARITIES } from '@ld/pixel-pitch-core'
import { RARITY_LABEL, RARITY_TEXT } from '../../lib/packs'
import { NO_FILTERS, SHOWS } from '../../lib/squad'
import { NationFlag } from './Chemistry'
import { chip } from './chip'

const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD']

const toggle = <T,>(list: readonly T[], value: T) => (list.includes(value) ? list.filter(entry => entry !== value) : [...list, value])

/**
 * Every way to narrow the Players list in one sheet, in place of rows of chips that ran off the side of the screen:
 * positions and rarities (any of those ticked), one nation, and who can train, merge or is locked. Each choice applies
 * at once; the list shows behind the sheet with what is on above it.
 */
export function FilterSheet({ open, filters, nations, count, onChange, onClose }: {
  open: boolean
  filters: SquadFilters
  nations: number[]
  count: number
  onChange: (next: SquadFilters) => void
  onClose: () => void
}) {
  const set = (change: Partial<SquadFilters>) => onChange({ ...filters, ...change })
  return (
    <BottomSheet open={open} title="Filter players" onClose={onClose}>
      <div className="flex flex-col gap-4 pb-2">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="pp-label pb-1.5">Position</legend>
          <div className="grid grid-cols-4 gap-1">
            {POSITIONS.map(position => (
              <button key={position} type="button" role="checkbox" aria-checked={filters.positions.includes(position)} className={chip(filters.positions.includes(position))} onClick={() => set({ positions: toggle(filters.positions, position) })}>
                {position}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="pp-label pb-1.5">Rarity</legend>
          <div className="flex flex-wrap gap-1">
            {RARITIES.map((rarity: Rarity) => (
              <button key={rarity} type="button" role="checkbox" aria-checked={filters.rarities.includes(rarity)} className={chip(filters.rarities.includes(rarity))} onClick={() => set({ rarities: toggle(filters.rarities, rarity) })}>
                <span className={RARITY_TEXT[rarity]}>{RARITY_LABEL[rarity]}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="pp-label pb-1.5">Show</legend>
          <div role="radiogroup" aria-label="Show" className="grid grid-cols-2 gap-1">
            {SHOWS.map(entry => (
              <button key={entry.value} type="button" role="radio" aria-checked={filters.show === entry.value} className={chip(filters.show === entry.value)} onClick={() => set({ show: entry.value })}>
                {entry.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="pp-label pb-1.5">Nation</legend>
          <div role="radiogroup" aria-label="Nation" className="flex flex-wrap gap-1">
            <button type="button" role="radio" aria-checked={filters.nation === null} className={chip(filters.nation === null)} onClick={() => set({ nation: null })}>All</button>
            {nations.map(nation => (
              <button key={nation} type="button" role="radio" aria-checked={filters.nation === nation} className={chip(filters.nation === nation)} onClick={() => set({ nation })}>
                <NationFlag nation={nation} named />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost min-h-12" onClick={() => onChange({ ...NO_FILTERS, search: filters.search })}>Clear</button>
          <button type="button" className="btn btn-primary min-h-12 flex-1" onClick={onClose}>{`Show ${count} ${count === 1 ? 'player' : 'players'}`}</button>
        </div>
      </div>
    </BottomSheet>
  )
}
