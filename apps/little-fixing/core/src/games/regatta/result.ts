import type { HowItWent } from '../../rules/big-day'
import type { Save } from '../../rules/types'
import type { Boat, Regatta, Sailor, SailSet } from './boats'
import { HEATS, OTHERS, SAIL_IF_YOU_ARE_NOT_THERE } from './boats'
import numbers from './numbers.json'
import { heatFor } from './race'

/** Three heats added up: six for the first, down to one for the last. */

export interface Standing {
  who: Sailor
  points: number
}

/** After however many heats there have been. When two are level, whoever did better in the last one is ahead. */
export function standings(save: Pick<Save, 'seed' | 'day'>, regatta: Regatta, boat: Boat, sails: readonly SailSet[]): Standing[] {
  const heats = sails.map((sail, heat) => heatFor(save, regatta, heat, boat, sail).boats.map(({ who }) => who))
  const placeIn = (order: readonly Sailor[] | undefined, who: Sailor) => order?.indexOf(who) ?? 0
  const everybody: Sailor[] = ['you', ...OTHERS]
  return everybody
    .map(who => ({ who, points: heats.reduce((sum, order) => sum + numbers.points[order.indexOf(who)]!, 0) }))
    .sort((one, other) => other.points - one.points || placeIn(heats.at(-1), one.who) - placeIn(heats.at(-1), other.who))
}

export type Went = 'cup' | 'placed' | 'chips'

/**
 * What it comes to if you go now. Mags sets the sail for whatever heats are left, and she sets it half way, because that is
 * how she sets everything.
 */
export function howItWent(save: Pick<Save, 'seed' | 'day'>, regatta: Regatta, boat: Boat, sails: readonly SailSet[]): HowItWent & { went: Went } {
  const all = Array.from({ length: HEATS }, (_, heat) => sails[heat] ?? SAIL_IF_YOU_ARE_NOT_THERE)
  const order = standings(save, regatta, boat, all)
  const place = order.findIndex(({ who }) => who === 'you') + 1
  return { went: place === 1 ? 'cup' : place === order.length ? 'chips' : 'placed', place, answer: boat.hull }
}

/** Yours until the next one, when it goes back on the table on the quay with everybody’s eye on it. */
export const hasTheCup = ({ bigDays }: Pick<Save, 'bigDays'>): boolean => bigDays.regatta?.went === 'cup' && !bigDays.regatta.isGoing
