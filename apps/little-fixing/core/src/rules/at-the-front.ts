import type { StallDay } from './haggling'
import type { Save, Village } from './types'
import numbers from './at-the-front.json'
import { isDesign } from './designs'
import { createDice } from './dice'
import { copySells, readCopy } from './finishes'
import { hasStory, stallDay, toPutOut } from './haggling'
import { salePlastic } from './items'
import { pitchToday } from './stall'

/**
 * What goes at the front of the table. From the third week, whoever minds the stall has heard something about who is out
 * tonight, and some of what is in the box would suit them and some would not. The right thing goes first, for more than is
 * on its ticket. The wrong one is only the wrong one: the evening is the same as it would have been.
 */

export type FrontId = 'wedding' | 'birthdays' | 'no-change' | 'raffle' | 'old-times' | 'new-baby'

/** Two lots, a week each, so the same thing is never said two weeks running at the same stall. */
const LOTS: readonly (readonly FrontId[])[] = [['wedding', 'no-change', 'old-times'], ['birthdays', 'raffle', 'new-baby']]

const priceOf = (village: Village, key: string) => copySells(village, readCopy(key))

/** Whether this is what they are after, out of everything that is going out tonight. */
export function suits(village: Village, save: Save, front: FrontId, key: string): boolean {
  const { item, finish } = readCopy(key)
  const prices = () => toPutOut(save).map(other => priceOf(village, other))
  switch (front) {
    case 'wedding': return finish !== undefined
    case 'birthdays': return isDesign(village, item)
    case 'no-change': return priceOf(village, key) === Math.min(...prices())
    case 'raffle': return priceOf(village, key) === Math.max(...prices())
    case 'old-times': return hasStory(village, item)
    case 'new-baby': return finish === undefined && salePlastic(village, save, item) === 'TPU'
  }
}

/** What has been heard tonight. Nothing, when all of the box would do or none of it would: then there is nothing to choose. */
export function heardTonight(village: Village, save: Save): FrontId | null {
  if (save.day < numbers.fromDay || !pitchToday(save))
    return null
  const week = Math.floor((save.day - 1) / 7)
  const lot = LOTS[week % LOTS.length]!
  const turn = Math.floor(week / LOTS.length) % lot.length
  const inOrder = createDice({ seed: save.seed, day: 1 }, `front-${week % LOTS.length}`).shuffle([...lot])
  const out = toPutOut(save)
  const isAChoice = (front: FrontId) => new Set(out.map(key => suits(village, save, front, key))).size === 2
  return [...inOrder.slice(turn), ...inOrder.slice(0, turn)].find(isAChoice) ?? null
}

/** Something in the box that they would have had. There always is one, on a night when anything is heard. */
export function wouldHaveGone(village: Village, save: Save): string | null {
  const front = heardTonight(village, save)
  return front && (toPutOut(save).find(key => suits(village, save, front, key)) ?? null)
}

/** What the right thing goes for, in whole pounds. */
export const frontPays = (village: Village, key: string): number => Math.round(priceOf(village, key) * (100 + numbers.paysMore) / 100)

/** Tonight, with this at the front. */
export function eveningWith(village: Village, save: Save, key: string): StallDay {
  const front = heardTonight(village, save)
  return front && toPutOut(save).includes(key) && suits(village, save, front, key) ? stallDay(village, save, { key, paid: frontPays(village, key) }) : stallDay(village, save)
}
