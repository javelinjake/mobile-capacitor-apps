import type { Upgrade, UpgradeId } from '../content/upgrades'
import type { Queue } from './queue'
import { UPGRADES } from '../content/upgrades'
import { ON_SALE, UPGRADE } from '../numbers'

export type UpgradeOnSale = Upgrade & { id: UpgradeId }

/** The three cheapest that haven't been bought. */
export function onSale(q: Queue): UpgradeOnSale[] {
  return UPGRADES.filter(upgrade => !q.bought.includes(upgrade.id)).slice(0, ON_SALE)
}

export function canAfford(q: Queue, upgrade: Upgrade): boolean {
  return q.money >= upgrade.price
}

/** Buys any of the three on sale. Asking for anything else, or for more than there is money for, does nothing. */
export function buy(q: Queue, id: UpgradeId): Queue {
  const upgrade = onSale(q).find(one => one.id === id)
  if (!upgrade || !canAfford(q, upgrade))
    return q
  const paid = { ...q, money: q.money - upgrade.price, bought: [...q.bought, id] }
  return upgrade.kind === 'people'
    ? { ...paid, arrivals: q.arrivals * UPGRADE.people }
    : { ...paid, takings: q.takings * UPGRADE.money }
}
