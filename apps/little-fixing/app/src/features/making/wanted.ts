import type { BenchId, FinishId, Order, PlasticId, Save, Village, WhyNot } from '@ld/little-fixing-core'
import { canHaveAFinish, countInTheBox, everyPart, findItem, finishesLeft, FOR_A_BIG_DAY, FOR_THE_STALL, forSale, hasStall, jobMinutes, orderStage, saleMinutes, stillToPrint, toMakeForADay, whyNot, whyNotSale } from '@ld/little-fixing-core'

/** What there is to print, and why a thing cannot be. The rules decide all of it; this only asks them. */

/** Which printer you are at. With a `bench`, it is the travelling one, plugged in there. */
export interface At {
  printer: string
  bench?: BenchId
  /** What you came to print, when you chose it before you got here. */
  item?: string
  /** What you had chosen to print it in, when you have been to the bench since. */
  plastic?: PlasticId
  /** You have said already that it need not go by the bench first. */
  isAsItIs?: boolean
}

/** One thing somebody wants printed. */
export interface Wanted {
  /** An order and the stall can both want the same thing, so this is not the thing’s own id. */
  id: string
  item: string
  for: 'job' | 'day' | 'order' | 'stall'
  /** The order that has waited longest, when it is for one. */
  order?: Order
  /** Pieces of a job still to print, people waiting for a copy, or copies in the box for the stall. */
  count: number
}

/** Everything wanted, the most wanted first: whoever asked, then a big day that is nearly here, then whoever ordered, then the box for the stall. */
export function toPrint(village: Village, save: Save, { bench }: At): Wanted[] {
  const jobs = save.asked.flatMap((item): Wanted[] => {
    const count = stillToPrint(village, save, item)
    return count > 0 ? [{ id: `job ${item}`, item, for: 'job', count }] : []
  })
  // The travelling printer is only for jobs, next to the job.
  return bench ? jobs : [...jobs, ...forTheDay(save), ...ordered(save), ...forTheBox(village, save)]
}

function forTheDay(save: Save): Wanted[] {
  return toMakeForADay(save).map(({ id }): Wanted => ({ id: `day ${id}`, item: id, for: 'day', count: 1 }))
}

/** What the rules call whoever a copy is for. */
export const whoItIsFor = ({ for: whoFor, order }: Wanted): string => whoFor === 'day' ? FOR_A_BIG_DAY : order?.id ?? FOR_THE_STALL

function ordered(save: Save): Wanted[] {
  const waiting = save.orders.filter(({ id }) => orderStage(save, id) === 'not-started')
  const items = [...new Set(waiting.map(({ item }) => item))]
  return items.map((item) => {
    const orders = waiting.filter(order => order.item === item)
    return { id: `order ${item}`, item, for: 'order', order: orders[0], count: orders.length }
  })
}

/** Whatever the box has fewest of comes first. */
function forTheBox(village: Village, save: Save): Wanted[] {
  if (!hasStall(save))
    return []
  return forSale(village, save)
    .map(({ id }): Wanted => ({ id: `stall ${id}`, item: id, for: 'stall', count: countInTheBox(save, id) }))
    .sort((a, b) => a.count - b.count)
}

/** The finishes a copy for the stall could be printed in, on this printer, with what is left of them. */
export function finishesFor(village: Village, save: Save, { printer }: At, item: string): FinishId[] {
  if (!canHaveAFinish(village, save, item, FOR_THE_STALL))
    return []
  return finishesLeft(village, save).map(({ id }) => id).filter(id => whyNotSale(village, save, printer, item, id) === null)
}

/** Why it cannot be printed here now, whatever it is made in. Being out of one plastic is not a reason while another would do. */
export function whyNotPrint(village: Village, save: Save, at: At, { item, for: whoFor }: Wanted): WhyNot | null {
  const { printer, bench } = at
  if (whoFor !== 'job') {
    const reason = whyNotSale(village, save, printer, item)
    return whoFor === 'stall' && finishesFor(village, save, at, item).length > 0 ? null : reason
  }
  const reasons = village.plastics.map(({ id }) => whyNot(village, save, printer, item, id, bench))
  return reasons.includes(null) ? null : reasons.find(reason => reason !== 'no-plastic') ?? 'no-plastic'
}

/** What you came for. Otherwise the first of them that this printer can start on, or the first of all when it can start on nothing. */
export function mostWanted(village: Village, save: Save, at: At, things: Wanted[]): Wanted | undefined {
  return things.find(({ item }) => item === at.item) ?? things.find(thing => whyNotPrint(village, save, at, thing) === null) ?? things[0]
}

/** Village minutes it takes on this printer. */
export function minutesFor(village: Village, save: Save, { printer }: At, { item, for: whoFor }: Wanted): number {
  return whoFor === 'job' ? jobMinutes(village, save, save.printers.find(({ id }) => id === printer)!, item) : saleMinutes(village, save, item)
}

/** "Vent clips, 8": a set says how many come in it. */
export function nameOf(village: Village, item: string): string {
  const { name } = findItem(village, item)
  const count = everyPart(village).find(({ id }) => id === item)?.count
  return count ? `${name}, ${count}` : name
}
