import type { EconomyState } from '@ld/skirting-board-gp-core'
import { goldCount } from '@ld/skirting-board-gp-core'
import { formatCompact, formatNumber } from '@ld/utils/number/format-number'
import { useEffect, useRef } from 'react'
import { formatDuration } from '@/lib/game/display'
import { CAREER } from '@/lib/game/game'
import { MedalIcon } from '@/lib/icons'
import { RIVALS } from '@/lib/roster'

/** The end of the story, once the House cup has a medal: how the season went. The game carries on behind it. */
export function SeasonEnd({ economy, onClose }: { economy: EconomyState, onClose: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    button.current?.focus({ preventScroll: true })
  }, [])
  const golds = goldCount(economy)
  const left = CAREER.races.length - golds
  const cup = economy.medals['cup-1'] ?? 1
  const [dot, marlow, pip] = RIVALS
  const figures: [string, string][] = [
    ['Time racing', formatDuration(economy.elapsed)],
    ['Laps', formatCompact(economy.laps)],
    ['Races', formatNumber(economy.races)],
    ['Golds', `${formatNumber(golds)} of ${formatNumber(CAREER.races.length)}`],
    ['Taps', formatCompact(economy.taps)],
    ['House moves', formatNumber(economy.moves)],
  ]
  return (
    <section className="absolute inset-x-3 top-1/2 z-20 max-h-[calc(100%-var(--safe-top)-var(--safe-bottom)-1rem)] -translate-y-1/2 overflow-y-auto" aria-labelledby="season-title" data-testid="season-end">
      <div className="sb-panel flex flex-col gap-3 bg-base-100 p-4">
        <div className="flex items-center gap-3">
          <MedalIcon medal={cup} className="size-14 shrink-0" />
          <h2 id="season-title" className="text-3xl font-bold leading-none">{cup === 3 ? 'The House cup is yours' : 'A medal in the House cup'}</h2>
        </div>
        <p className="text-base leading-snug">{`One toy car under a bed, and now every room in the house. ${dot.name} shook your hand, ${marlow.name} asked who does your motors, and ${pip.name} wants a lift home.`}</p>
        <dl className="grid grid-cols-2 gap-2">
          {figures.map(([label, value]) => (
            <div key={label} className="border border-keyline/60 p-2">
              <dt className="text-xs text-base-content/70">{label}</dt>
              <dd className="sb-num text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-snug text-base-content/80">{left > 0 ? `The team races on. There ${left === 1 ? 'is 1 gold' : `are ${formatNumber(left)} golds`} still to win.` : 'Every race won in gold. There is nothing left in this house to beat.'}</p>
        <button ref={button} type="button" className="btn btn-primary sb-clip min-h-12 text-lg" onClick={onClose}>Keep racing</button>
      </div>
    </section>
  )
}
