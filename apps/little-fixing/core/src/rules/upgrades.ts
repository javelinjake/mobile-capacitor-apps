import type { Box, Job, PlasticId, Print, Save } from './types'
import { everyPart } from './items'
import { village } from './village'

/** How a save from each older version of the game becomes one of the next. */

export type Stored = Record<string, unknown>
/** Turns a save of one version into the next. The new number is written for it. */
export type Upgrade = (old: Stored) => Stored

/** What version 1 called an order: one thing, for one person. */
interface Order { id: string, item: string, price: number, note: number }
/** As much of a version 1 save as this has to look at. Any of it might not be there. */
type VersionOne = Partial<Pick<Save, 'day' | 'fitted' | 'shelf' | 'carrying'>> & {
  orders?: Order[]
  printers?: { job: (Print & Pick<Job, 'left' | 'takes'>) | null }[]
}

const IN_A_BOX = 5

/** What something to sell was made in, back then. Nothing for a thing the game no longer has. */
function plasticOf(old: VersionOne, item: string): PlasticId | undefined {
  return old.fitted?.[item]?.plastic ?? [...village.everyday, ...everyPart(village)].find(({ id }) => id === item)?.plastic
}

/**
 * Version 1 had orders, of one thing each. Now they are boxes: up to five orders in a box, oldest first, at the prices they
 * were ordered at. The ones that were ready go in boxes of their own, taped up and just as ready, and so do the ones in
 * your hands, so that nothing you could have been paid for today has to wait for something you have not printed. The ones
 * on a printer stay there, and are kept apart from any that nobody has started, for the same reason.
 */
function ordersIntoBoxes(stored: Stored): Stored {
  const old = stored as VersionOne
  const { orders = [], shelf = [], carrying = [], printers = [], day = 1 } = old
  const jobs = printers.flatMap(({ job }) => job ?? [])
  const isFor = ({ id }: Order) => (print: Print) => print.for === id
  const groups = new Map<string, { plastic: PlasticId, isDone: boolean, orders: Order[] }>()
  for (const order of orders) {
    const where = carrying.some(isFor(order)) ? 'held' : shelf.some(isFor(order)) ? 'ready' : jobs.some(isFor(order)) ? 'printing' : 'to come'
    const plastic = [...carrying, ...shelf, ...jobs].find(isFor(order))?.plastic ?? plasticOf(old, order.item)
    if (!plastic)
      continue
    // The next number up once one of these is full.
    const so = (index: number) => `${where}, ${plastic}, ${index}`
    let index = 0
    while (groups.get(so(index))?.orders.length === IN_A_BOX)
      index++
    const group = groups.get(so(index)) ?? { plastic, isDone: where === 'held' || where === 'ready', orders: [] }
    groups.set(so(index), { ...group, orders: [...group.orders, order] })
  }
  const boxed = [...groups.values()].map((group, index) => ({ ...group, id: `box-${index + 1}` }))
  const boxFor = (print: Print) => boxed.find(group => group.orders.some(order => isFor(order)(print)))
  /** One parcel for each box, where the first thing in it was. The rest of its things are in there with it. */
  const asParcels = (prints: Print[]) => prints.flatMap((print) => {
    const box = boxFor(print)
    if (!box)
      return [print]
    return box.orders[0]!.id === print.for ? [{ ...print, for: box.id }] : []
  })
  return {
    ...stored,
    boxes: boxed.map(({ id, plastic, isDone, orders: [first, ...rest] }): Box => ({
      id,
      plastic,
      pieces: [first!, ...rest].map(({ item, price }) => ({ item, price, isDone })),
      day,
      note: first!.note,
    })),
    nextBox: boxed.length + 1,
    shelf: asParcels(shelf),
    carrying: asParcels(carrying),
    ...(old.printers ? { printers: printers.map(printer => printer.job && boxFor(printer.job) ? { ...printer, job: { ...printer.job, for: boxFor(printer.job)!.id } } : printer) } : {}),
  }
}

/**
 * One for every time the shape has changed, by the version it starts from. When it changes: raise `SAVE_VERSION`, write
 * the step from the old number here, and keep every older step for good. Somebody's village depends on it.
 */
export const UPGRADES: Readonly<Record<number, Upgrade>> = { 1: ordersIntoBoxes }
