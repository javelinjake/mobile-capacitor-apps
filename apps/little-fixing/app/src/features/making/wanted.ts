import type { BenchId, Box, FinishId, Laying, PlasticId, Plate, Save, ToLay, Village, WhyNot } from '@ld/little-fixing-core'
import { boxesToLay, canHaveAFinish, countInTheBox, everyPart, fillForMe, findItem, finishesLeft, FOR_A_BIG_DAY, FOR_THE_STALL, jobMinutes, planBoxes, plateMinutes, repairsToLay, restOf, saleMinutes, salePlastic, sparesToPrint, stallThings, stillToLay, stillToPrint, toMakeForADay, uses, whyNot, whyNotPlate, whyNotSale } from '@ld/little-fixing-core'
import { boxName } from '@/lib/several'

/** What there is to print, and why a thing cannot be. The rules decide all of it; this only asks them. */

/** Which printer you are at. With a `bench`, it is the travelling one, plugged in there. */
export interface At {
  printer: string
  bench?: BenchId
  /** What you came to print, when you chose it before you got here: a thing, or a box or a plate by its id. */
  item?: string
  /** What you had chosen to print it in, when you have been to the bench since. */
  plastic?: PlasticId
  /** You have said already that it need not go by the bench first. */
  isAsItIs?: boolean
}

/** One thing somebody wants printed, or everything that is wanted all together. */
export interface Wanted {
  /** A box and the stall can both want the same thing, so this is not the thing’s own id. */
  id: string
  /** The only thing there is, or the first of several. */
  item: string
  /** Something for a big day, a plate you have laid out already, a box to lay out, or something out of a box that is too big for a plate. */
  for: 'job' | 'day' | 'plate' | 'box' | 'big' | 'stall'
  /** Everything that would be printed. */
  items: string[]
  /** What it is out of, for a box and for something big. */
  box?: Box
  plate?: Plate
  /** Pieces of a job still to print, things on the plate or in the box, or copies in the box for the stall. */
  count: number
}

/** Everything wanted, the most wanted first: whoever asked, a big day that is nearly here, whatever is laid out, every box, the village plans you have begun, and the things for the stall. */
export function toPrint(village: Village, save: Save, { bench }: At): Wanted[] {
  const jobs = save.asked.flatMap((item): Wanted[] => {
    const count = stillToPrint(village, save, item)
    return count > 0 ? [{ id: `job ${item}`, item, items: [item], for: 'job', count }] : []
  })
  // The travelling printer is only for jobs, next to the job.
  return bench ? jobs : [...jobs, ...forTheDay(save), ...laidOut(save), ...boxed(village, save, boxesToLay(save)), ...boxed(village, save, planBoxes(save)), ...forTheStall(village, save)]
}

function forTheDay(save: Save): Wanted[] {
  return toMakeForADay(save).map(({ id }): Wanted => ({ id: `day ${id}`, item: id, items: [id], for: 'day', count: 1 }))
}

/** What the rules call whoever a copy is for. */
export const whoItIsFor = ({ for: whoFor, box }: Wanted): string => whoFor === 'day' ? FOR_A_BIG_DAY : box?.id ?? FOR_THE_STALL

function laidOut(save: Save): Wanted[] {
  return save.plates.map((plate) => {
    const items = plate.things.map(({ item }) => item)
    return { id: plate.id, item: items[0]!, items, for: 'plate', plate, count: items.length }
  })
}

/** What is left of each box, the one that has waited longest first. Only one from an older game can have anything big in it. */
function boxed(village: Village, save: Save, boxes: readonly Box[]): Wanted[] {
  return boxes.flatMap((box): Wanted[] => {
    const items = restOf(village, save, box).map(({ item }) => item)
    const big = stillToLay(save, box).filter(item => !items.includes(item))
    return [
      ...items.length > 0 ? [{ id: box.id, item: items[0]!, items, for: 'box' as const, box, count: items.length }] : [],
      ...[...new Set(big)].map((item): Wanted => ({ id: `${box.id} ${item}`, item, items: [item], for: 'big', box, count: big.filter(other => other === item).length })),
    ]
  })
}

/** The plates it would go on in this printer: the one you laid out, or as many as “Fill it for me” makes of a box. */
export function platesOf(village: Village, save: Save, { printer }: At, { box, plate, for: whoFor }: Wanted): Laying[] {
  if (plate)
    return [plate]
  const isLarge = save.printers.some(({ id, kind }) => id === printer && kind === 'large')
  return whoFor === 'box' && box ? fillForMe(village, save, box, isLarge ? 'large' : 'small') : []
}

/**
 * What it has to be made in, and prints’ worth of it to get started. No plastic at all for a job, where that is up to you. A
 * plate in a finish says which, because the van’s plain PLA is no help to it.
 */
export function takesPlastic(village: Village, save: Save, at: At, wanted: Wanted): { plastic: PlasticId | null, finish?: FinishId, needed: number } {
  const [first] = platesOf(village, save, at, wanted)
  if (first)
    return { plastic: first.plastic, finish: first.finish, needed: first.things.length }
  return { plastic: wanted.for === 'job' ? null : salePlastic(village, save, wanted.item), needed: uses(findItem(village, wanted.item)) }
}

/** Your drawings as well, and before there is a stall whatever is asked for on the notice board. Whatever the box has fewest of comes first. */
function forTheStall(village: Village, save: Save): Wanted[] {
  return sparesToPrint(village, save)
    .map(({ id }): Wanted => ({ id: `stall ${id}`, item: id, items: [id], for: 'stall', count: countInTheBox(save, id) }))
    .sort((a, b) => a.count - b.count)
}

/** The finishes a copy for the stall could be printed in, on this printer, with what is left of them. */
export function finishesFor(village: Village, save: Save, { printer }: At, item: string): FinishId[] {
  if (!canHaveAFinish(village, save, item, FOR_THE_STALL))
    return []
  return finishesLeft(village, save).map(({ id }) => id).filter(id => whyNotSale(village, save, printer, item, id) === null)
}

/** Why it cannot be printed here now, whatever it is made in. Being out of one plastic is not a reason while another would do. */
export function whyNotPrint(village: Village, save: Save, at: At, wanted: Wanted): WhyNot | null {
  const { printer, bench } = at
  const { item, for: whoFor } = wanted
  const [first] = platesOf(village, save, at, wanted)
  if (first)
    return whyNotPlate(village, save, printer, first)
  if (whoFor !== 'job') {
    const reason = whyNotSale(village, save, printer, item)
    return whoFor === 'stall' && finishesFor(village, save, at, item).length > 0 ? null : reason
  }
  const reasons = village.plastics.map(({ id }) => whyNot(village, save, printer, item, id, bench))
  return reasons.includes(null) ? null : reasons.find(reason => reason !== 'no-plastic') ?? 'no-plastic'
}

/** What you came for. Otherwise the first of them that this printer can start on, or the first of all when it can start on nothing. */
export function mostWanted(village: Village, save: Save, at: At, things: Wanted[]): Wanted | undefined {
  const cameFor = at.item === undefined ? undefined : things.find(({ id }) => id === at.item) ?? things.find(({ items }) => items.includes(at.item!))
  return cameFor ?? things.find(thing => whyNotPrint(village, save, at, thing) === null) ?? things[0]
}

/** Village minutes it takes on this printer, or the first plate of it does. */
export function minutesFor(village: Village, save: Save, at: At, wanted: Wanted): number {
  const { item, for: whoFor } = wanted
  const [first] = platesOf(village, save, at, wanted)
  if (first)
    return plateMinutes(village, save, first.things, at.printer)
  return whoFor === 'job' ? jobMinutes(village, save, save.printers.find(({ id }) => id === at.printer)!, item) : saleMinutes(village, save, item, at.printer)
}

/**
 * What a plate of your own would begin with in this plastic, now that you know what a plate is: a repair, once there is
 * something for it to share with, or something for the stall, which can always do with more. Null for what has a plate to
 * itself. A box is not company from this side: its plate is where a repair joins it.
 */
export function toShare(village: Village, save: Save, { printer, bench }: At, { item, for: whoFor }: Wanted, plastic: PlasticId): ToLay | null {
  const isFree = !bench && save.printers.some(({ id, kind }) => id === printer && kind !== 'travelling')
  if (!isFree || save.skills.plate === undefined)
    return null
  const forTheStall = stallThings(village, save, plastic)
  if (whoFor === 'stall')
    return forTheStall.find(thing => thing.item === item) ?? null
  const repairs = repairsToLay(village, save)
  const hasCompany = repairs.length > 1 || forTheStall.length > 0
  return whoFor === 'job' && hasCompany ? repairs.find(repair => repair.item === item) ?? null : null
}

/** "Vent clips, 8": a set says how many come in it. */
export function nameOf(village: Village, item: string): string {
  const { name } = findItem(village, item)
  const count = everyPart(village).find(({ id }) => id === item)?.count
  return count ? `${name}, ${count}` : name
}

/** What to call it on its own page and in the list: the thing itself, or how many there are together. */
export function titleOf(village: Village, { item, for: whoFor, box, count }: Wanted): string {
  if (whoFor === 'plate')
    return `A plate of ${count}`
  return whoFor === 'box' && box ? boxName(box) : nameOf(village, item)
}
