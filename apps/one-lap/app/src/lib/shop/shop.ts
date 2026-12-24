import type { Shop } from './shop.types'
import { liveShop } from './shop.live'

/** The real store, or the pretend one in development, tests and the playtest build. See `raceApi` for why it is written this way. */
export const shop: Shop = import.meta.env.VITE_DATA_MODE === 'live'
  ? liveShop
  : {
      isOpen: true,
      start: async () => undefined,
      priceOf: async id => (await import('./shop.mock')).mockShop.priceOf(id),
      buy: async id => (await import('./shop.mock')).mockShop.buy(id),
      restore: async () => (await import('./shop.mock')).mockShop.restore(),
    }

export function startShop(userId: string) {
  void shop.start(userId).catch(() => undefined)
}
