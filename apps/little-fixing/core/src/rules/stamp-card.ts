import type { Save, Village } from './types'

/**
 * Pat's card: a stamp for every spool you pay for over a counter, and when there is only the free one to go, the next is
 * free. Dov stamps it too. What comes by van does not count, because nobody was there to stamp it.
 */

/** Stamps on a full card: one fewer than the spools, because the last one is the free one. */
export const stampsOnACard = ({ rules }: Village) => rules.stamps.freeSpoolEvery - 1

export function isNextSpoolFree(village: Village, save: Save): boolean {
  return save.stamps >= stampsOnACard(village)
}

/** One more stamp for a spool, or as many as somebody has to give you. More than a card holds go on the next one. */
export function stamped(save: Save, stamps = 1): Save {
  return { ...save, stamps: save.stamps + stamps }
}

/** Handed over for the free spool. A stamp you were given on top of a full card starts the next one. */
export function cardHandedIn(village: Village, save: Save): Save {
  return { ...save, stamps: save.stamps - stampsOnACard(village) }
}
