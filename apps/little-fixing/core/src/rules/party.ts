import type { Save } from './types'
import { bigDayOn } from './big-days'
import { dayName } from './calendar'
import { hasReward, PARTY_OPENS } from './rewards'

/**
 * The housewarming. Bex asks everybody round once there is nothing left to mend in the house, for six o’clock that evening.
 * If you are not there they come again on the next evening that suits, so it cannot be missed. It is over in the morning.
 */

/** The scene where Bex tells you, the one as you walk in, and what is left of it in the morning. */
export const PARTY_ASKED = 'reward-housewarming'
export const PARTY = 'housewarming'
const PARTY_OVER = 'housewarming-over'

/** The market is on a Friday and the stall is on a Saturday. */
const BUSY = ['Friday', 'Saturday']

/** An evening with nothing else on it. Nobody has a party on the night the light comes back. */
export function isFreeEvening({ day, fitted }: Pick<Save, 'day' | 'fitted'>): boolean {
  return !bigDayOn(day) && !BUSY.includes(dayName(day)) && fitted['lens-gear']?.day !== day
}

/** She can ask you today, and still have time to put mugs out. */
export const canBeAsked = (save: Save): boolean => hasReward(save, 'housewarming') && isFreeEvening(save) && save.minute < PARTY_OPENS

/** They are coming this evening, or they are here. */
export function isPartyTonight(save: Save): boolean {
  return hasReward(save, 'housewarming') && save.seen.includes(PARTY_ASKED) && !save.seen.includes(PARTY_OVER) && isFreeEvening(save)
}

export const isPartyOn = (save: Save): boolean => isPartyTonight(save) && save.minute >= PARTY_OPENS

/** It is the day after. */
export const isPartyOver = (save: Save): boolean => save.seen.includes(PARTY_OVER)

/** There has been a lamp in every window ever since. */
export const isHouseLit = (save: Save): boolean => isPartyOn(save) || isPartyOver(save)

/** The evening they are coming, if they have been asked and have not been: this one, or the next with nothing else on it. */
export function partyDay(save: Save): number | null {
  if (!save.seen.includes(PARTY_ASKED) || save.seen.includes(PARTY))
    return null
  let day = save.day
  while (!isFreeEvening({ day, fitted: save.fitted }))
    day++
  return day
}

/** In the morning, if you were there. */
export function clearUp(save: Save): Save {
  return save.seen.includes(PARTY) && !isPartyOver(save) ? { ...save, seen: [...save.seen, PARTY_OVER] } : save
}
