import type { GameConfig, GameResponse, Product } from '@ld/pixel-pitch-core'
import { passActive } from '@ld/pixel-pitch-core'

/** The gems a product pays. */
function gemsIn(product: Product) {
  return product.rewards.reduce((sum, reward) => sum + (reward.kind === 'gems' ? reward.amount : 0), 0)
}

/**
 * Whether the club shows a purchase of `product` yet: `before` is the club from before the store took the money, `after`
 * one the server has answered with since. Each kind is checked by what paying for it changes (core's `applyPurchase`),
 * not by any change at all: gems spent, or a reward claimed, must not read as paid.
 *
 * A gem pack is the one with no mark of its own: it counts as paid once the gems have gone up by at least what it pays.
 * With no club from before (the cache was empty and the sync failed), a gem pack is never taken as paid.
 */
export function purchaseLanded(product: Product, before: GameResponse | null, after: GameResponse, config: GameConfig) {
  const was = before?.club.state
  const is = after.club.state
  switch (product.kind) {
    case 'pass':
      // Bought while one is running, it pays gems instead.
      return before && passActive(before.club.state, before.now, config)
        ? is.idle.gems - before.club.state.idle.gems >= config.pass.duplicateGems
        : passActive(is, after.now, config)
    case 'licence':
      return is.perks.licence && !was?.perks.licence
    case 'starter':
      return is.starterOffer.bought && !was?.starterOffer.bought
    case 'gems':
      return was !== undefined && is.idle.gems - was.idle.gems >= gemsIn(product)
  }
}
