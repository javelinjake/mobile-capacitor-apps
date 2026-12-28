import type { Beach } from '../rules/beach'
import type { Save } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { beachRules, canSort, isSandbankOpen, isTideOut, lyingOn, onTheBelt, pickUpFromBeach, windBeach } from '../rules/beach'
import { DAYS_IN_A_MONTH } from '../rules/calendar'
import { createDice } from '../rules/dice'
import { canGo } from '../rules/jobs'

/** Somebody who goes along the beach before the day gets going, and takes what they find to Dov’s once there is enough. */

/** Real seconds to walk the length of the sand and back, to pick one thing up, to sort ten, and to be rowed out to the sandbank. */
export const BEACH_TAKES = { stroll: 14, pickUp: 2, sort: 55, row: 20 }
/** They are not down there every day. */
const MORNINGS_A_MONTH = 4
const NOON = 12 * 60

const goesToday = (save: Save) => createDice(save, 'goes to the beach').next() < MORNINGS_A_MONTH / DAYS_IN_A_MONTH

/** Everything on the sand, one at a time. */
export function pickItClean(save: Save, where: Beach = 'tideline'): Save {
  return Array.from({ length: beachRules[where].spots }, (_, spot) => spot).reduce((now, spot) => pickUpFromBeach(now, where, spot), save)
}

export function beachErrands(save: Save, { goesToTheBeach, fillsTheBook }: Kind): Errand[] {
  if (!goesToTheBeach)
    return []
  const isMorning = save.minute < NOON && isTideOut(save) && canGo(save, 'street')
  const lying = isMorning && goesToday(save) ? lyingOn(save, 'tideline').length : 0
  // Some of the finds are only ever out there.
  const out = isMorning && fillsTheBook && isSandbankOpen(save) && goesToday(save) ? lyingOn(save, 'sandbank').length : 0
  return [
    ...(out > 0 ? [{ at: 'beach' as const, seconds: BEACH_TAKES.row + out * BEACH_TAKES.pickUp, act: (now: Save) => pickItClean(now, 'sandbank') }] : []),
    ...(lying > 0 ? [{ at: 'beach' as const, seconds: BEACH_TAKES.stroll + lying * BEACH_TAKES.pickUp, act: (now: Save) => pickItClean(now) }] : []),
    ...(canSort(save) && canGo(save, 'harbour') ? [{ at: 'tubs' as const, seconds: BEACH_TAKES.sort, act: (now: Save) => windBeach(now, onTheBelt(now).map(({ tub }) => tub)) }] : []),
  ]
}
