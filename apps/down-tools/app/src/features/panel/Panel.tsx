import type { Amount, CrewId, DigState } from '@ld/down-tools-core'
import type { ReactNode } from 'react'
import type { TabIconName } from '@/lib/icons'
import { BALANCE, crewOffer, crewShown, gearOffer, kitShown, knowHowFor, PERK_IDS, perkOffer } from '@ld/down-tools-core'
import { useEffect, useRef, useState } from 'react'
import { TabIcon } from '@/lib/icons'
import { CrewTab } from './CrewTab'
import { HoleTab } from './HoleTab'
import { KitTab } from './KitTab'
import { ShelfTab } from './ShelfTab'
import { ToolsTab } from './ToolsTab'

const TABS: readonly { id: TabIconName, label: string }[] = [
  { id: 'tools', label: 'Tools' },
  { id: 'crew', label: 'Crew' },
  { id: 'kit', label: 'Kit' },
  { id: 'shelf', label: 'Shelf' },
  { id: 'hole', label: 'New hole' },
]
const AMOUNTS: readonly { value: Amount, label: string }[] = [
  { value: 1, label: '×1' },
  { value: 10, label: '×10' },
  { value: 'max', label: 'Max' },
]

/** Which tabs have something worth opening them for. */
function news(dig: DigState): Record<TabIconName, boolean> {
  const gain = knowHowFor(dig, BALANCE)
  return {
    tools: gearOffer(dig, BALANCE, 'tool').canBuy || gearOffer(dig, BALANCE, 'bucket').canBuy,
    crew: crewShown(dig).some(id => crewOffer(dig, BALANCE, id).canBuy),
    kit: kitShown(dig, BALANCE).some(id => BALANCE.kit[id].price <= dig.money),
    shelf: false,
    // Worth it once it would teach at least half as much again as has ever been learned.
    hole: (gain > 0 && gain >= dig.learned / 2) || PERK_IDS.some(id => perkOffer(dig, BALANCE, id).canBuy),
  }
}

/** Everything there is to spend money on, under the hole, and the tabs to get about in it. */
export function Panel({ dig, onHired }: { dig: DigState, onHired: (id: CrewId) => void }) {
  const [tab, setTab] = useState<TabIconName>('tools')
  const [amount, setAmount] = useState<Amount>(1)
  const body = useRef<HTMLDivElement>(null)
  const waiting = news(dig)
  useEffect(() => {
    if (body.current)
      body.current.scrollTop = 0
  }, [tab])

  const shown: Record<TabIconName, () => ReactNode> = {
    tools: () => <ToolsTab dig={dig} amount={amount} />,
    crew: () => <CrewTab dig={dig} amount={amount} onHired={onHired} />,
    kit: () => <KitTab dig={dig} />,
    shelf: () => <ShelfTab dig={dig} />,
    hole: () => <HoleTab dig={dig} onFilled={() => setTab('tools')} />,
  }
  const many = tab === 'tools' || tab === 'crew'

  return (
    <section className="flex h-[41%] min-h-[17.5rem] shrink-0 flex-col bg-base-100" aria-label="What to buy" data-testid="panel">
      <div ref={body} role="tabpanel" id="dt-panel" aria-labelledby={`dt-tab-${tab}`} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 pt-2">
        {many
          ? (
              <div className="mb-1.5 flex items-center justify-end gap-1" role="radiogroup" aria-label="How many to buy at once">
                {AMOUNTS.map(({ value, label }) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={amount === value}
                    className={`dt-num h-9 min-w-14 rounded-xl px-3 text-base font-extrabold ${amount === value ? 'bg-base-content text-base-100' : 'bg-base-200 text-base-content/80'}`}
                    onClick={() => setAmount(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )
          : null}
        {shown[tab]()}
      </div>
      <div role="tablist" aria-label="What to buy" className="grid shrink-0 grid-cols-5 border-t-2 border-neutral bg-base-200 pb-[var(--safe-bottom)]">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`dt-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="dt-panel"
            data-testid={`tab-${id}`}
            className={`relative flex h-14 flex-col items-center justify-center gap-0.5 ${tab === id ? 'bg-base-100 text-primary' : 'text-base-content/75'}`}
            onClick={() => setTab(id)}
          >
            <TabIcon name={id} className="size-6" />
            <span className="whitespace-nowrap text-sm font-bold leading-none">{label}</span>
            {waiting[id] && tab !== id ? <span className="absolute right-[24%] top-1.5 size-3 rounded-full border-2 border-base-200 bg-primary" data-testid={`news-${id}`} aria-label="Something to buy" role="img" /> : null}
          </button>
        ))}
      </div>
    </section>
  )
}
