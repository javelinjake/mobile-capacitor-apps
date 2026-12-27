import type { HowItWent } from '../../rules/big-day'
import type { Save } from '../../rules/types'
import type { Boat, Regatta, Sailor, SailSet } from './boats'
import { bigDays as allYear, firstDayOf } from '../../rules/big-days'
import { DAYS_IN_A_YEAR, yearOf } from '../../rules/calendar'
import { HEATS, HULLS, OTHERS, SAIL_IF_YOU_ARE_NOT_THERE, SAILS, WEIGHTS } from './boats'
import numbers from './numbers.json'
import { heatFor } from './race'

/** The day of the year it is on, which is the same every year. */
const FIRST_ONE = firstDayOf(allYear.find(({ id }) => id === 'regatta')!)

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

/** The boat as it went in the water, and the sail for each heat there has been: `wide back in out`. */
export const asBookmark = ({ hull, weight }: Boat, sails: readonly SailSet[]): string => [hull, weight, ...sails].join(' ')

/** And read back. Null for anything that could not have been in a race, and then you are on the slip with a boat to get ready. */
export function fromBookmark(bookmark = ''): { boat: Boat, sails: SailSet[] } | null {
  const [one, other, ...rest] = bookmark.split(' ')
  const hull = HULLS.find(id => id === one)
  const weight = WEIGHTS.find(id => id === other)
  const sails = rest.flatMap(word => SAILS.find(id => id === word) ?? [])
  const isRight = sails.length === rest.length && sails.length > 0 && sails.length <= HEATS
  return hull && weight && isRight ? { boat: { hull, weight }, sails } : null
}

/**
 * Yours until the morning of the next one, when it goes back on the table on the quay to be won. If you never go to that one
 * it is won by somebody else, so it does not come back by itself.
 */
export function hasTheCup({ bigDays, day }: Pick<Save, 'bigDays' | 'day'>): boolean {
  const { went, year = 0, isGoing } = bigDays.regatta ?? {}
  const years = yearOf(day) - year
  const isBeforeIt = day - DAYS_IN_A_YEAR * (yearOf(day) - 1) < FIRST_ONE
  return went === 'cup' && !isGoing && (years === 0 || (years === 1 && isBeforeIt))
}
