import type { Delivery, Save, Village } from './types'
import { dayName } from './calendar'
import { createDice } from './dice'
import { copySells, readCopy } from './finishes'
import { sparesToPrint } from './printing'
import { regularsFor, shelfHolds, windowHolds } from './rewards'
import { giftsCome } from './sending'
import { bank } from './takings'

/**
 * What goes on by itself once somebody has thanked you: maize on a Monday, a night boat on a Friday, and Pat’s window all
 * week. And the two places you choose what goes in, which are Pat’s window and the shelf in your bedroom.
 */

/** Whoever left a parcel that did not come in Pat’s van: by the reward it is for, which is how its name begins. */
const parcelFrom = (reward: string, day: number) => `${reward}-${day}`

/** Who a parcel is from, when it is not one you ordered. */
export function broughtBy(save: Save, { id }: Delivery) {
  return regularsFor(save).find(({ reward }) => id.startsWith(`${reward}-`)) ?? null
}

/** Puts on the step whatever comes on this day of the week, once. */
export function whatComesToday(save: Save): Save {
  const name = dayName(save.day)
  const coming = regularsFor(save).filter(({ reward, day }) => day === name && !save.deliveries.some(({ id }) => id === parcelFrom(reward, save.day)))
  if (coming.length === 0)
    return save
  return {
    ...save,
    deliveries: [...save.deliveries, ...coming.map(({ reward, spool, finishes = [] }): Delivery => ({
      id: parcelFrom(reward, save.day),
      day: save.day,
      spools: spool ? { [spool]: 1 } : {},
      ...(finishes.length > 0 ? { finishes: { [createDice(save, reward).pick(finishes)]: 1 } } : {}),
    }))],
  }
}

/**
 * Everything you could put in Pat’s window: whatever you make to sell, anything in the box in a finish, and what is in there
 * already, though Pat has sold the last of it. By what the box calls it.
 */
export function windowChoices(village: Village, save: Save): string[] {
  const inThere = save.patsWindow.filter(key => key !== null)
  const inTheBox = [...Object.keys(save.stock), ...inThere].sort()
  return [...new Set([...sparesToPrint(village, save).map(({ id }) => id), ...inTheBox])]
}

/** One of each thing and no more. Putting one where another already is changes the two of them round, so nothing you chose is ever pushed off. */
function arranged(now: (string | null)[], place: number, key: string | null): (string | null)[] {
  const from = key === null ? -1 : now.indexOf(key)
  return now.map((other, index) => index === place ? key : index === from ? now[place]! : other)
}

/** Three different things. Choosing nothing leaves a gap, which is what it had before. */
export function putInWindow(village: Village, save: Save, place: number, key: string | null): Save {
  const holds = windowHolds(save)
  if (place < 0 || place >= holds || (key !== null && !windowChoices(village, save).includes(key)))
    return save
  const now = Array.from({ length: holds }, (_, index) => save.patsWindow[index] ?? null)
  if (now[place] === key)
    return save
  return { ...save, patsWindow: arranged(now, place, key) }
}

/** The day’s one of each, out of the box and paid for, at the price on the ticket. */
export function sellFromTheWindow(village: Village, save: Save): Save {
  const sold = save.patsWindow.slice(0, windowHolds(save)).filter((key): key is string => key !== null && (save.stock[key] ?? 0) > 0)
  if (sold.length === 0)
    return save
  const stock = Object.fromEntries(Object.entries(save.stock).map(([key, count]) => [key, sold.includes(key) ? count - 1 : count] as const).filter(([, count]) => count > 0))
  return bank({ ...save, stock }, { what: 'window', count: sold.length, money: sold.reduce((sum, key) => sum + copySells(village, readCopy(key)), 0) })
}

/**
 * Everything you have ever made that would go on a shelf: the first one of each thing you mended, which Bex has kept, and
 * one of whatever is in the box, and what somebody far off has sent you. Nothing is used up by being looked at.
 */
export function shelfChoices(village: Village, save: Save): string[] {
  const mended = [...village.parts, ...village.extras].filter(({ id, pieces }) => !pieces && save.fitted[id]).map(({ id }) => id)
  return [...new Set([...mended, ...giftsCome(save), ...Object.keys(save.stock).sort(), ...save.homeShelf.filter(key => key !== null)])]
}

/** One of each on it, so something that is up already moves along, or changes places with whatever was there. */
export function putOnShelf(village: Village, save: Save, place: number, key: string | null): Save {
  const holds = shelfHolds(save)
  if (place < 0 || place >= holds || (key !== null && !shelfChoices(village, save).includes(key)))
    return save
  const now = Array.from({ length: holds }, (_, index) => save.homeShelf[index] ?? null)
  if (now[place] === key)
    return save
  return { ...save, homeShelf: arranged(now, place, key) }
}
