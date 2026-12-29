import type { UpgradeId } from '@ld/the-queue-core'
import { ON_SALE, onSale, UPGRADE, writeEffect, writePrice } from '@ld/the-queue-core'
import { KindIcon } from '@/components/icons'
import { game, useQueue, useSettings } from '@/lib/game/game'

/** One upgrade on sale. White with a solid price when there's enough for it, and an outlined price when there isn't. */
function UpgradeRow({ id }: { id: UpgradeId }) {
  const upgrade = onSale(game.getView().save.queue).find(one => one.id === id)
  const canAfford = useQueue(queue => queue.money >= (upgrade?.price ?? Infinity))
  const { plainNumbers, buttonsLeft } = useSettings()
  if (!upgrade)
    return null
  return (
    <button
      type="button"
      data-press
      aria-disabled={!canAfford}
      className={`flex min-h-17 w-full items-center gap-3 rounded-field px-3 py-1.5 text-left ${buttonsLeft ? 'flex-row-reverse' : ''} ${canAfford ? 'bg-white' : 'bg-out-of-reach'}`}
      onClick={() => game.buy(id)}
    >
      <span className="flex w-8 shrink-0 flex-col items-center">
        <KindIcon kind={upgrade.kind} />
        <span className="text-[0.9375rem] font-extrabold leading-[1.1]">{writeEffect(UPGRADE[upgrade.kind])}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-extrabold leading-[1.2]">{upgrade.name}</span>
        <span className="block text-[0.9375rem] font-medium leading-tight">{upgrade.line}</span>
      </span>
      <span className={`flex h-11 min-w-[4.625rem] shrink-0 items-center justify-center whitespace-nowrap rounded-[0.625rem] border-2 border-ink px-2 text-lg font-extrabold ${canAfford ? 'bg-ink text-queue' : ''}`}>
        {writePrice(upgrade.price, { plain: plainNumbers })}
      </span>
    </button>
  )
}

/** The three on sale. There's always room for three, so nothing moves when the last ones go. */
export function Upgrades() {
  const ids = useQueue(queue => onSale(queue).map(upgrade => upgrade.id).join(' '))
  return (
    <ul className="flex flex-col gap-2" style={{ minHeight: `${ON_SALE * 4.25 + (ON_SALE - 1) * 0.5}rem` }}>
      {ids === '' ? null : ids.split(' ').map(id => <li key={id}><UpgradeRow id={id as UpgradeId} /></li>)}
    </ul>
  )
}
