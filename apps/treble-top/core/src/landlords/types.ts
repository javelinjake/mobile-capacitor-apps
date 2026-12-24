import type { Hit, Scoring } from '../run/types'

/** The ids are in every save and every tonight’s run, so one is never changed or used again. */
export type LandlordId = 'sheila' | 'twins' | 'norm' | 'dot' | 'stan' | 'trev'
export type PubId = 'anchor' | 'lamb' | 'crooked'

/** A house rule, in the same terms as a mat. */
export interface Landlord {
  id: LandlordId
  name: string
  /** What they say about it. */
  says: string
  rule: string
  /** A share of the usual target, for how hard the rule bites. */
  ease: number
  /** What the landlord won’t have, after the mats have had their say. */
  refuses?: (hit: Hit, scoring: Scoring) => boolean
  /** Places the board turns after every dart. */
  turns?: number
  /** Throwing in the dark: how much more a dart wanders. */
  dark?: number
  dartsInATurn?: number
}

export interface Pub {
  id: PubId
  name: string
  free: boolean
  /** One of them is in each run. */
  landlords: readonly [LandlordId, LandlordId]
}
