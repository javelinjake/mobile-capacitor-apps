import type { DigState, KitEffect, KitId } from '@ld/down-tools-core'
import { BALANCE, KIT_IDS, kitShown } from '@ld/down-tools-core'
import { formatNumber, formatPercent } from '@ld/utils/number/format-number'
import { haptics } from '@/lib/feedback'
import { price, times } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { Picture } from '@/lib/pictures'
import { playSound } from '@/lib/sounds'
import { CREW_WORDS, KIT_PICTURES, KIT_WORDS } from '@/lib/words/work'
import { BuyRow } from './BuyRow'

function does(effect: KitEffect): string {
  switch (effect.kind) {
    case 'dig': return `Everybody digs ${times(effect.by)}`
    case 'crew': return `${CREW_WORDS[effect.who].name} ${times(effect.by)}`
    case 'pay': return `Muck sells for ${times(effect.by)}`
    case 'tapShare': return `Taps bring ${formatPercent(effect.add)} more crew`
    case 'hurryFill': return 'Tapping hurries them up sooner'
    case 'hurryDrain': return 'They stay hurried for longer'
    case 'hurryTop': return 'Flat out is faster still'
    case 'lumpChance': return 'More big lumps when you tap'
  }
}

/** Things bought once, for this hole. */
export function KitTab({ dig }: { dig: DigState }) {
  const shown = kitShown(dig, BALANCE)
  const buy = (id: KitId) => {
    if (!game.buyKit(id).ok)
      return false
    playSound('double')
    haptics.tick('heavy')
    return true
  }
  return (
    <div className="flex flex-col gap-2">
      {shown.length === 0
        ? <p className="px-2 py-4 text-center text-lg text-base-content/80">{dig.kit.length === KIT_IDS.length ? 'That is everything in the shop.' : 'Nothing else in the shop yet. Hire somebody or dig a bit deeper.'}</p>
        : (
            <ul className="flex flex-col gap-1.5">
              {shown.map((id) => {
                const { price: cost, effect } = BALANCE.kit[id]
                return (
                  <BuyRow
                    key={id}
                    id={id}
                    picture={KIT_PICTURES[id] ?? id}
                    name={KIT_WORDS[id].name}
                    line={(
                      <>
                        <span className="block truncate font-bold text-secondary">{does(effect)}</span>
                        <span className="block truncate">{KIT_WORDS[id].line}</span>
                      </>
                    )}
                    price={price(cost)}
                    near={dig.money / cost}
                    canBuy={cost <= dig.money}
                    onBuy={() => buy(id)}
                  />
                )
              })}
            </ul>
          )}
      {dig.kit.length > 0
        ? (
            <section className="rounded-2xl bg-base-200/60 p-2" aria-label="Kit you have">
              <p className="px-1 text-base font-bold">{`In the van: ${formatNumber(dig.kit.length)} of ${formatNumber(KIT_IDS.length)}`}</p>
              <ul className="flex flex-wrap gap-1">
                {dig.kit.map(id => <li key={id} title={KIT_WORDS[id].name}><Picture name={KIT_PICTURES[id] ?? id} className="size-9" /></li>)}
              </ul>
            </section>
          )
        : null}
    </div>
  )
}
