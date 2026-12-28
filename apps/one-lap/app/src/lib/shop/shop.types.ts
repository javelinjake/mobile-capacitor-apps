import type { PurchaseResult } from '@ld/native/purchases'

/** The store on this phone. The server is told by the store itself, and only the server says who owns what. */
export interface Shop {
  /** Whether there is a store here at all. In a browser there is not. */
  isOpen: boolean
  /** Ties what is bought to this account. */
  start: (userId: string) => Promise<void>
  /** A season's price in this store's money, ready to show. Null when the store does not have it. */
  priceOf: (seasonId: string) => Promise<string | null>
  buy: (seasonId: string) => Promise<PurchaseResult>
  /** Looks for seasons bought before, on this store account. Gives their ids. */
  restore: () => Promise<string[]>
}
