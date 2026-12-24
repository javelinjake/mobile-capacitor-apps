import type { CareerConfig, EconomyState, Plan, Race } from '@ld/skirting-board-gp-core'
import type { GadgetSaving } from '@/lib/career/gadgets'
import { partsOf, slotsIn } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { useMemo, useState } from 'react'
import { formatGap } from '@/lib/career/advice'
import { gadgetSavings } from '@/lib/career/gadgets'
import { PART_LABEL } from '@/lib/career/tour-words'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'

/** Gadgets listed before the player asks for the rest. */
const SHOWN = 6

/** Which gadgets to put on the car for a race: what each would save with this plan, the most useful first. */
export function GadgetPicker({ economy, career, race, plan }: { economy: EconomyState, career: CareerConfig, race: Race, plan: Plan }) {
  const slots = slotsIn(economy.tour.house)
  // Only what the times depend on: the economy itself is new four times a second.
  const { parts, fitted } = economy.tour
  const { level } = economy
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const savings = useMemo(() => gadgetSavings(economy, career, race, plan), [parts, fitted, level, career, race, plan])
  // On when the sheet opened, or touched since: these never leave the list while it is being used.
  const [pinned, setPinned] = useState(() => new Set(fitted))
  const [all, setAll] = useState(false)
  if (slots === 0 || partsOf(economy).length === 0)
    return null
  const shown = savings.filter((part, rank) => pinned.has(part.id) || (part.alone > 0 && (all || rank < SHOWN)))
  const hidden = savings.filter(part => !shown.includes(part))
  const more = hidden.filter(part => part.alone > 0).length
  const idle = hidden.length - more
  return (
    <fieldset data-testid="gadgets">
      <legend className="text-lg font-bold">Gadgets</legend>
      <p className="text-sm leading-snug text-base-content/80">
        {/* The same words however many are on: a line that came and went would move the list under the player's thumb. */}
        {slots === 1 ? 'One fits on the car. Another takes its place.' : `${formatNumber(slots)} fit on the car. One more takes the place of the one on longest.`}
      </p>
      <div className="mt-1 flex flex-col gap-1">
        {shown.map(part => (
          <Gadget
            key={part.id}
            part={part}
            onToggle={() => {
              haptics.tick('light')
              setPinned(before => new Set(before).add(part.id))
              game.togglePart(part.id)
            }}
          />
        ))}
      </div>
      {more > 0 ? <button type="button" className="btn btn-outline mt-1 min-h-12 w-full text-lg" onClick={() => setAll(true)}>{`Show ${formatNumber(more)} more`}</button> : null}
      {idle > 0 ? <p className="mt-1 text-sm text-base-content/80">{`${formatNumber(idle)} ${idle === 1 ? 'other does' : 'others do'} nothing in this race.`}</p> : null}
    </fieldset>
  )
}

function Gadget({ part: { id, level, fitted, ms }, onToggle }: { part: GadgetSaving, onToggle: () => void }) {
  return (
    <label className={`relative flex min-h-12 cursor-pointer items-center gap-2 border-2 px-3 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-keyline ${fitted ? 'border-primary bg-base-300' : 'border-construction'}`}>
      <input
        type="checkbox"
        checked={fitted}
        className="sr-only"
        onChange={onToggle}
      />
      <span className={`flex size-5 shrink-0 items-center justify-center border-2 ${fitted ? 'border-primary bg-primary text-primary-content' : 'border-construction'}`} aria-hidden="true">
        {fitted ? <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M2 6.5 5 9.5 10 3" /></svg> : null}
      </span>
      <span className="min-w-0 flex-1 truncate text-lg font-bold leading-none -my-0.5 py-0.5">{PART_LABEL[id]}</span>
      <span className="shrink-0 text-sm text-base-content/80">{`Level ${formatNumber(level)}`}</span>
      <span className="sb-num w-16 shrink-0 text-right text-sm">{ms > 0 ? `−${formatGap(ms)}` : 'No help'}</span>
    </label>
  )
}
