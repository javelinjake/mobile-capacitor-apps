import type { Shop } from './shop.types'
import { mockStorage } from '@/lib/platform/mock-storage'
import { changeWorld } from '@/lib/race/mock/world'

const BOUGHT_KEY = 'one-lap-mock-bought'
const bought = () => JSON.parse(mockStorage().getItem(BOUGHT_KEY) ?? '[]') as string[]

const give = (seasonIds: string[]) => changeWorld(world => ({ ...world, me: { ...world.me, seasons: [...new Set([...world.me.seasons, ...seasonIds])] } }))

/** A store where everything is free. It remembers what was bought apart from the account, so Restore has something to find. */
export const mockShop: Shop = {
  isOpen: true,
  async start() {},
  priceOf: async () => '£3.99',
  async buy(seasonId) {
    mockStorage().setItem(BOUGHT_KEY, JSON.stringify([...new Set([...bought(), seasonId])]))
    give([seasonId])
    return 'purchased'
  },
  async restore() {
    give(bought())
    return bought()
  },
}
