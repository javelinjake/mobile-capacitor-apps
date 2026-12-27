import type { DayName } from './calendar'
import type { FinishId, PlasticId, Save, Who } from './types'
import { PRINTS_A_SPOOL } from './items'
import data from './sets.json'
import { rules } from './village'

/**
 * What finishing a place, or your own house, has changed about how you play. One function to a reward, each of them only
 * reading the save, so nothing else has to know what a reward is called. What there is to finish is in `sets.ts`.
 */

/** Your house gives three, and every place one. The villages down the line have theirs in `villages.json`. */
export type RewardId = 'home-shelf' | 'airing-cupboard' | 'housewarming' | 'pats-window' | 'harbour' | 'maize' | 'painted-sign' | 'window-seat' | 'big-plate' | 'night-boats'
/** From everybody, for so many presents: `thanks` in `rules/designs.json`. */
export type ThanksId = 'every-finish' | 'bunting' | 'thank-you-shelf' | 'everybody'

/** Somebody who brings you the same thing on the same day of every week. */
export interface Regular {
  reward: RewardId
  who: Who
  day: DayName
  spool?: PlasticId
  /** One of these, and which is a surprise. */
  finishes?: FinishId[]
}

const { gives } = data as unknown as { gives: { shelfHolds: number, printsInASpool: number, windowHolds: number, stallSells: number, railcarTakes: number, party: { opens: number }, regulars: Regular[] } }

type Rewarded = Pick<Save, 'rewards'>
export const hasReward = ({ rewards }: Rewarded, id: RewardId | ThanksId): boolean => rewards.includes(id)

/** The airing cupboard keeps it dry, and there is more good printing in a dry spool. */
export const printsInASpool = (save: Rewarded): number => hasReward(save, 'airing-cupboard') ? gives.printsInASpool : PRINTS_A_SPOOL

/** As many as sell in one evening on the stall. More people stop when it has a sign on it. */
export const STALL_SELLS = rules.stall.sells
export const stallSells = (save: Rewarded): number => hasReward(save, 'painted-sign') ? gives.stallSells : STALL_SELLS

/** Village minutes on the railcar, when you have a seat by the window. Nothing when you have not. */
export const quickRide = (save: Rewarded): number | null => hasReward(save, 'window-seat') ? gives.railcarTakes : null

/** Places on the shelf in your bedroom, and in Pat’s window. None until it is yours. */
export const shelfHolds = (save: Rewarded): number => hasReward(save, 'home-shelf') ? gives.shelfHolds : 0
export const windowHolds = (save: Rewarded): number => hasReward(save, 'pats-window') ? gives.windowHolds : 0

/** Fitz on a Monday, and the night boat on a Friday. */
export const regularsFor = (save: Rewarded): Regular[] => gives.regulars.filter(({ reward }) => hasReward(save, reward))

/** When the housewarming begins, in minutes since midnight. */
export const PARTY_OPENS = gives.party.opens
