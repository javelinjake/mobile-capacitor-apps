import type { Printer, Save, Village, Who } from './types'
import { isDaytime } from './calendar'
import { createDice } from './dice'
import { countInTheBox } from './finishes'
import { countFitted, find, findItem, forSale, PRINTS_A_SPOOL, salePlastic, uses } from './items'
import { bigEnough, fit, hasCracked, isForJob, stillToPrint } from './jobs'
import { payFor } from './order-book'
import { FOR_THE_STALL, hasStall, orderStage, startSale, whyNotSale } from './printing'
import { rules } from './village'
import { villageOf } from './villages'

/** The people who join you, and what they do by themselves. Nobody is hired and nobody is paid: they ask. */

/** As many as sell in one evening on the stall. Nobody makes more than that for it by themselves. */
export const STALL_SELLS = rules.stall.sells
/** Prints of every plastic that helpers leave alone, so there is always enough for a job: a spool of each. */
export const KEPT_BACK = PRINTS_A_SPOOL

export function helpers(village: Village, save: Save): Who[] {
  const has = (part: string) => save.fitted[part] !== undefined
  const { devAtPrinters, martaAtParts } = village.rules.helpers
  const joined: Partial<Record<Who, boolean>> = {
    Bex: bigEnough(village, save, 'shop'),
    Dev: ownPrinters(save).length >= devAtPrinters,
    Marta: countFitted(village, save) >= martaAtParts,
    Tomasz: has('belt-roller'),
    Wren: has('star-map-pins'),
  }
  return (Object.keys(joined) as Who[]).filter(who => joined[who])
}

/** The ones that stay where you work. The travelling printer goes about in your bag, and takes up no room. */
export function ownPrinters(save: Save): Printer[] {
  return save.printers.filter(({ kind }) => kind !== 'travelling')
}

/** Orders are in their boxes by the time you get there: Marta packs them, or the belt from the works does. */
export function packsItself(village: Village, save: Save): boolean {
  return helpers(village, save).some(who => who === 'Marta' || who === 'Tomasz')
}

/** Everything whoever is about would do this minute. The very same save when there is nothing to do. */
export function letThemHelp(village: Village, save: Save): Save {
  const joined = helpers(village, save)
  if (joined.length === 0)
    return save
  const isDay = isDaytime(save.minute)
  let after = save
  if (isDay && joined.includes('Wren'))
    after = fitCracked(village, after)
  if (isDay && joined.includes('Tomasz'))
    after = takeToPat(after)
  return joined.includes(isDay ? 'Bex' : 'Dev') ? restart(village, after) : after
}

/** Wren takes a new one of anything that has cracked and fits it, unless you are already on your way with one, or it is an hour down the line. */
function fitCracked(village: Village, save: Save): Save {
  let after = save
  for (const print of save.shelf) {
    const { part, bench } = print
    if (print.for || bench || villageOf(part) || !hasCracked(village, after, part) || after.carrying.some(isForJob(part)))
      continue
    const { carrying } = after
    const held = { ...after, shelf: after.shelf.filter(other => other !== print), carrying: [print] }
    after = { ...fit(village, held, part, createDice(save, `wren ${part}`).next()), carrying }
  }
  return after
}

/** Tomasz takes what the belt has packed straight to Pat, so it is paid for without you. */
function takeToPat(save: Save): Save {
  const packed = save.shelf.filter(print => print.for)
  if (packed.length === 0)
    return save
  return payFor({ ...save, shelf: save.shelf.filter(print => !packed.includes(print)) }, packed.map(print => print.for!))
}

/** Enough plastic for one of these and still a spool of it for you. */
const isPlenty = (village: Village, save: Save, item: string) => save.spools[salePlastic(village, save, item)] - uses(findItem(village, item)) >= KEPT_BACK

const canSpare = (village: Village, save: Save, { id }: Printer, item: string) => whyNotSale(village, save, id, item) === null && isPlenty(village, save, item)

/** Bex by day and Dev by night: idle printers get the oldest order they can do, or something for the stall. */
function restart(village: Village, save: Save): Save {
  const idle = ownPrinters(save).filter(({ job }) => !job)
  if (idle.length < 2)
    return save
  const left = leftForYou(village, save, idle)
  let waiting = save.orders.filter(({ id }) => orderStage(save, id) === 'not-started')
  let after = save
  /** What one small printer cannot start, the next one cannot either, and this runs every minute. */
  const nothingFor = new Set<Printer['kind']>()
  for (const printer of idle) {
    if (left.includes(printer) || nothingFor.has(printer.kind))
      continue
    const before = after
    const order = waiting.find(({ item }) => canSpare(village, before, printer, item))
    after = order ? startSale(village, before, printer.id, order.item, order.id) : makeForTheStall(village, before, printer)
    waiting = waiting.filter(other => other !== order)
    if (after === before)
      nothingFor.add(printer.kind)
  }
  return after
}

/**
 * One idle printer is always left for you, so a job somebody has only just asked for can start at once. While a big one
 * is waiting to be printed, so is a large printer.
 */
function leftForYou(village: Village, save: Save, idle: Printer[]): Printer[] {
  const isBigWaiting = save.asked.some(id => find(village, id).big && stillToPrint(village, save, id) > 0)
  const large = isBigWaiting ? idle.find(({ kind }) => kind === 'large') : undefined
  const others = idle.filter(printer => printer !== large)
  const yours = others.find(({ kind }) => kind === 'small') ?? others[0]
  return [large, yours].filter(printer => printer !== undefined)
}

/** Somebody will see to it that there is something in the box by the next stall: they are helping, there is a printer besides the one that is left for you, and there is plastic to spare. */
export function fillsTheBox(village: Village, save: Save): boolean {
  const isAnybodyPrinting = helpers(village, save).some(who => who === 'Bex' || who === 'Dev')
  return isAnybodyPrinting && hasStall(save) && ownPrinters(save).length > 1 && forSale(village, save).some(({ id }) => isPlenty(village, save, id))
}

/** Whatever the box has fewest of, in any finish, and the dearest of those. Theirs are always plain. */
function makeForTheStall(village: Village, save: Save, printer: Printer): Save {
  if (!hasStall(save))
    return save
  const coming = save.printers.flatMap(({ job }) => job?.for === FOR_THE_STALL ? [job] : [])
  const count = (item: string) => countInTheBox(save, item) + coming.filter(({ part }) => part === item).length
  const total = Object.values(save.stock).reduce((sum, number) => sum + number, 0) + coming.length
  if (total >= STALL_SELLS)
    return save
  const [next] = forSale(village, save)
    .filter(({ id }) => canSpare(village, save, printer, id))
    .sort((a, b) => count(a.id) - count(b.id) || b.sells - a.sells)
  return next ? startSale(village, save, printer.id, next.id, FOR_THE_STALL) : save
}
