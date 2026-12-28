import type { Sent } from './sending'

/** What a save keeps about the days after the ending, besides the letters. `Save` in `types.ts` has all of it. */
export interface SinceTheLight {
  /** Every printer you have paid to send to somewhere else, the first of them first. */
  sent: Sent[]
}
