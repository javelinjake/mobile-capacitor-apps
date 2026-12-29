import type { KitType } from '@ld/mudfest-core'
import type { FestivalView } from '@/lib/game/festival'
import { DAYS, enoughFor, priceOf } from '@ld/mudfest-core'
import { Fill, Panel } from '@/components/poster'
import { playSound } from '@/lib/audio'
import { festival } from '@/lib/game/game'
import { cash, KIT_WORDS } from '@/lib/words'

const TOOLS = ['bar', 'loos', 'chips', 'slide', 'boards'] as const

/** What is in hand, what it costs, and whether there is enough of it for everybody who is coming. */
export function BuildPanel({ view, thumbs }: { view: FestivalView, thumbs: Partial<Record<KitType, string>> }) {
  const { weekend, tool, note } = view
  if (!weekend)
    return null
  const coming = DAYS[weekend.day].people * 10
  const enough = (type: KitType) => type === 'bar' || type === 'loos' || type === 'chips' ? enoughFor(weekend, type) / coming : null
  return (
    <Panel className="!pt-1.5 !gap-2">
      <p className="flex h-10 items-center justify-center text-center text-base leading-5 font-semibold text-balance" aria-live="polite" data-testid="line">{note || KIT_WORDS[tool].tip}</p>
      <div role="radiogroup" aria-label="What to put down" className="grid grid-cols-5 gap-1.5">
        {TOOLS.map((type) => {
          const on = tool === type
          const price = priceOf(weekend, type)
          const share = enough(type)
          return (
            <button
              key={type}
              type="button"
              role="radio"
              aria-checked={on}
              data-press=""
              data-testid={`tool-${type}`}
              className={`mf-ticket relative flex min-w-0 flex-col items-center gap-0.5 bg-base-200 px-1 pt-1 pb-2 ${on ? 'mf-held' : ''} ${price > weekend.money ? 'opacity-50' : ''}`}
              onClick={() => {
                festival.setTool(type)
                playSound('board')
              }}
            >
              {thumbs[type] ? <img src={thumbs[type]} alt="" className="aspect-square w-full" /> : null}
              <span className="text-sm leading-tight font-bold whitespace-nowrap">{KIT_WORDS[type].name}</span>
              <span className={`text-sm leading-tight ${on ? 'text-primary' : 'text-base-content/75'}`}>{cash(price)}</span>
              <span className="mt-1 block h-2 w-full px-1">
                {share === null ? null : <Fill label={`Enough for ${Math.round(share * 100)}% of them`} of={share} className={share >= 0.95 ? 'bg-success' : 'bg-secondary'} />}
              </span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="btn btn-primary mf-big"
        onClick={() => {
          festival.openGates()
          playSound('gates')
        }}
      >
        Open the gates
      </button>
    </Panel>
  )
}
