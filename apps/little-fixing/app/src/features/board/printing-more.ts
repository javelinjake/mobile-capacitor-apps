import type { Printer, RoomId, Save } from '@ld/little-fixing-core'
import { findItem, forSale, hasStall, orderStage, ownPrinters, village, villageOf, whyNotSale, WORK_ROOM } from '@ld/little-fixing-core'

/** From the pegboard to a printer: whether there is any call for another one, and where to go to make it. */

/** Your printers, if this is the room they are in. */
const printersIn = (save: Save, room: RoomId): Printer[] => WORK_ROOM[save.place] === room ? ownPrinters(save) : []

/** The ones beside you that are big enough for it. */
const bigEnough = (save: Save, room: RoomId, item: string) => printersIn(save, room).filter(({ kind }) => !findItem(village, item).big || kind === 'large')

/** The one to make it on: one that can start now, or failing that a free one, whose page says what is in the way. */
export function printerFor(save: Save, room: RoomId, item: string): Printer | undefined {
  const free = bigEnough(save, room, item).filter(({ job }) => !job)
  return free.find(({ id }) => whyNotSale(village, save, id, item) === null) ?? free[0]
}

/** Orders for one of these that nothing is being printed for yet. */
export function ordersFor(save: Save, item: string): number {
  return save.orders.filter(order => order.item === item && orderStage(save, order.id) === 'not-started').length
}

/** Why there is no printing another one just now, in words, or null when you can. */
export function whyNoMore(save: Save, room: RoomId, item: string): string | null {
  if (village.parts.find(({ id }) => id === item)?.pieces)
    return 'There’s only the one lighthouse.'
  const down = villageOf(item)
  if (down)
    return `That one’s only any use at ${down.name}.`
  if (!forSale(village, save).some(({ id }) => id === item))
    return 'That needs the large printer.'
  if (!hasStall(save) && ordersFor(save, item) === 0)
    return 'Nobody’s after one today.'
  const here = bigEnough(save, room, item)
  if (here.length === 0 || here.some(({ job }) => !job))
    return null
  if (here.length < printersIn(save, room).length)
    return 'It needs a large printer, and that’s busy just now.'
  return here.length === 1 ? 'Your printer’s busy just now.' : 'Your printers are all busy just now.'
}

const WHERE: Partial<Record<RoomId, string>> = { bedroom: 'up in your room', garage: 'in the garage', shop: 'in your shop', works: 'at the works' }

/** What to be told when you are looking at a pegboard and the printers are somewhere else. */
export const goToThem = ({ place }: Pick<Save, 'place'>): string => `The printers are ${WHERE[WORK_ROOM[place]]}. That’s the place to print another.`
