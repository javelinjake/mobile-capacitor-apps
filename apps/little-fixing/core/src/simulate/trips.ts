import type { AreaId, Save } from '../rules/types'
import type { OtherVillage } from '../rules/villages'
import type { Errand } from './errands'
import type { Spot } from './walks'
import { isForJob, pickUp } from '../rules/jobs'
import { canRide, isVillage, partsOf, RAILCAR_HOME, villageOf, villages } from '../rules/villages'

/** An hour down the line and an hour back: when it is worth it, and what goes in the bag. */

/** Real seconds on board, with an announcement to read. */
export const RIDE_SECONDS = 12

export const haltAt = (area: AreaId): Spot => `halt-${isVillage(area) ? area : RAILCAR_HOME}`

/** Whether two places are on the same side of the line. */
export const isSameSide = (one: AreaId, other: AreaId) => haltAt(one) === haltAt(other)

/** Everything made for a village stays on the shelf until there is a trip to take it on. */
export const isForLater = (part: string) => villageOf(part) !== null

/** As much of what is ready for there as there are hands for. */
export function packFor(save: Save, one: OtherVillage): Save {
  return save.shelf.filter(({ part, for: buyer, bench }) => !buyer && !bench && villageOf(part)?.id === one.id).reduce((after, { part }) => pickUp(after, part), save)
}

/** Asked for and measured, and nowhere near ready: it is better to wait and take it all at once. */
function isStillToCome(save: Save, part: string): boolean {
  return save.measured.includes(part) && save.asked.includes(part)
    && ![...save.carrying, ...save.shelf].some(isForJob(part))
}

/** Somewhere there is plenty to do, by somebody who has done all there is to do here and has everything ready to bring. */
export function whereTo(save: Save, all: readonly Errand[], areaOf: (spot: Spot) => AreaId): OtherVillage | null {
  return villages.find(one => canRide(save, one.id)
    && !partsOf(one).some(part => isStillToCome(save, part))
    && (packFor(save, one) !== save || all.some(({ at }) => areaOf(at) === one.id))) ?? null
}
