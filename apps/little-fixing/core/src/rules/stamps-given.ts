import type { Reward } from './quests'
import type { Save, Village } from './types'
import { bigDayGifts } from './big-day'
import { isOver } from './quests'
import { stampsOnACard } from './stamp-card'

/** Pat’s card, when somebody gives you stamps for it: whether you have been told what it is for, and how full it is now. */
export interface CardNow {
  stamps: number
  holds: number
}

/** Somebody has given you stamps before, at the end of a side quest or on a big day. */
function haveBeenGivenSome(village: Village, save: Save): boolean {
  const isStamps = (gift: Reward) => 'stamps' in gift
  return village.quests.list.some(quest => isStamps(quest.gives) && isOver(save, quest))
    || Object.entries(save.bigDays).some(([id, { went }]) => went !== undefined && bigDayGifts(village, save, id, went).some(isStamps))
}

/** The card with these on it, or null for the first time, when you want telling what it is for. `before` is the save without them. */
export function cardWith(village: Village, before: Save, gift: Reward): CardNow | null {
  return 'stamps' in gift && haveBeenGivenSome(village, before) ? { stamps: before.stamps + gift.stamps, holds: stampsOnACard(village) } : null
}
