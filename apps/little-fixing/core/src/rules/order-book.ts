import type { Order, Save, Village } from './types'
import { isFriday, isMonday } from './calendar'
import { createDice } from './dice'
import { countFitted, findItem, forSale } from './items'
import { bigEnough } from './jobs'
import { bank } from './takings'

/** What people order from your pegboard: how many a morning, of what, and being paid for it. */

/** An order's `note` is a roll from 0 up to this. Whoever writes the notes takes the remainder. */
export const NOTE_ROLLS = 1000

export function ordersItHolds(village: Village, save: Save): number {
  return village.places.find(({ id }) => id === save.place)!.printers * village.rules.orders.aPrinterSpace
}

/** How many new orders this morning brings, before anybody’s friends, and before the box is full. */
export function ordersToday(village: Village, save: Save): number {
  const fitted = countFitted(village, save)
  const has = (part: string) => save.fitted[part] !== undefined
  const { aDay, partsForOneMore, shopPartsForOneMore, withVisitors, onMarketDay } = village.rules.orders
  return aDay
    + Math.floor(fitted / partsForOneMore)
    + (has('ticket-machine-gear') ? withVisitors : 0)
    + (bigEnough(village, save, 'shop') ? Math.floor(fitted / shopPartsForOneMore) : 0)
    + (has('lantern-clips') && isFriday(save.day) ? onMarketDay : 0)
}

/**
 * This morning's orders, on the end of the ones still waiting. On a Monday the friends of people from the stall come
 * first, for the thing they were told about, and any the box has no room for try again the Monday after. Nothing comes
 * while the garden gate is shut, because nobody could post it.
 */
export function morningOrders(village: Village, save: Save): Save {
  const room = ordersItHolds(village, save) - save.orders.length
  if (!save.open.includes('street') || room <= 0)
    return save
  const friends = isMonday(save.day) ? save.friends.slice(0, room) : []
  const items = [...friends, ...choose(village, save, Math.min(ordersToday(village, save), room - friends.length))]
  const dice = createDice(save, 'notes')
  const orders = items.map((item, index): Order => ({
    id: `order-${save.nextOrder + index}`,
    item,
    price: findItem(village, item).sells,
    note: dice.int(0, NOTE_ROLLS - 1),
  }))
  return { ...save, orders: [...save.orders, ...orders], nextOrder: save.nextOrder + orders.length, friends: save.friends.slice(friends.length) }
}

/**
 * What gets ordered. Every thing you sell comes round once before any comes round twice, so the three everyday things
 * are nearly all of it to begin with, and only fill the gaps later.
 */
function choose(village: Village, save: Save, count: number): string[] {
  const dice = createDice(save, 'orders')
  const things = forSale(village, save).map(({ id }) => id)
  const chosen: string[] = []
  while (chosen.length < count)
    chosen.push(...dice.shuffle(things))
  return chosen.slice(0, Math.max(0, count))
}

/** These orders have reached Pat: they are paid for, and gone from the book. */
export function payFor(save: Save, orderIds: readonly string[]): Save {
  const posted = save.orders.filter(({ id }) => orderIds.includes(id))
  if (posted.length === 0)
    return save
  const money = posted.reduce((sum, { price }) => sum + price, 0)
  return bank({ ...save, orders: save.orders.filter(order => !posted.includes(order)) }, { what: 'posted', count: posted.length, money })
}
