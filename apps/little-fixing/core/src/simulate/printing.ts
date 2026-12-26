import type { Item } from '../rules/items'
import type { Order, PlasticId, Printer, Save, Village } from '../rules/types'
import type { Kind } from './kinds'
import { BEDTIME } from '../rules/calendar'
import { ownPrinters } from '../rules/helpers'
import { find, findItem, forSale, salePlastic, uses } from '../rules/items'
import { pickUp, stillToPrint } from '../rules/jobs'
import { boxUp } from '../rules/orders'
import { canHaveAFinish, FOR_THE_STALL, hasStall, startSale, whyNotSale } from '../rules/printing'
import { stallSells } from '../rules/rewards'
import { startJob } from './bench'
import { plasticFor } from './kinds'
import { isForLater } from './trips'

/** What the player does by their printers: take what is ready, put the next things on, and box up the orders. */

/** From this time of day, whatever goes on is for the morning, so the longest goes on first. */
const LAST_ROUND = BEDTIME - 60
/** This many parcels are worth a walk by themselves. */
const ARMFUL = 4
/** So is this much of the room standing idle. */
const STANDING_IDLE = 0.5

export const idlePrinters = (save: Save): Printer[] => ownPrinters(save).filter(({ job }) => !job)

/** Orders nothing is being printed for yet. */
export function ordersToStart(save: Save): Order[] {
  const started = new Set([...save.printers.map(({ job }) => job?.for), ...save.shelf.map(print => print.for), ...save.carrying.map(print => print.for)])
  return save.orders.filter(({ id }) => !started.has(id))
}

const isBig = (village: Village, id: string) => find(village, id).big

/** Small printers first, so the large one is there when something big comes along. */
function startJobs(village: Village, save: Save, kind: Kind): Save {
  let after = save
  for (const id of save.asked.filter(job => save.measured.includes(job))) {
    const wanted = stillToPrint(village, after, id)
    const printers = wanted === 0 ? [] : idlePrinters(after).toSorted((a, b) => Number(a.kind === 'large') - Number(b.kind === 'large'))
    const able = isBig(village, id) ? printers.filter(printer => printer.kind === 'large') : printers
    for (const printer of able.slice(0, wanted))
      after = startJob(village, after, kind, { printer: printer.id, id, plastic: plasticFor(village, kind, id) })
  }
  return after
}

/** A large printer is kept for a big job that has been asked for and cannot start this minute. */
function printersForSale(village: Village, save: Save): Printer[] {
  const isBigWaiting = save.asked.some(id => isBig(village, id) && stillToPrint(village, save, id) > 0)
  return idlePrinters(save).filter(({ kind }) => !isBigWaiting || kind !== 'large')
}

/** The quickest first, so they can be posted today, and the longest first overnight. */
function startOrders(village: Village, save: Save): Save {
  const printers = printersForSale(village, save)
  if (printers.length === 0)
    return save
  const sooner = (a: Item, b: Item) => save.minute >= LAST_ROUND ? b.minutes - a.minutes : a.minutes - b.minutes
  let waiting = ordersToStart(save).map(order => ({ ...order, thing: findItem(village, order.item) })).toSorted((a, b) => sooner(a.thing, b.thing))
  let after = save
  for (const printer of printers) {
    const next = waiting.find(({ item }) => whyNotSale(village, after, printer.id, item) === null)
    if (next)
      after = startSale(village, after, printer.id, next.item, next.id)
    waiting = waiting.filter(other => other !== next)
  }
  return after
}

/** Their own filament, for whatever can be made of it. It only does for the stall. */
function beachFor(village: Village, save: Save, item: Item): 'beach' | undefined {
  return save.finishes.beach >= uses(item) && canHaveAFinish(village, save, item.id, FOR_THE_STALL) ? 'beach' : undefined
}

/** An evening's worth for the stall: one of each before there are two of anything, and the dearest first. */
function startForStall(village: Village, save: Save): Save {
  let after = save
  for (const printer of hasStall(save) ? printersForSale(village, save) : []) {
    const coming = after.printers.flatMap(({ job }) => job?.for === FOR_THE_STALL ? [job.part] : [])
    const count = (id: string) => (after.stock[id] ?? 0) + coming.filter(part => part === id).length
    if (Object.values(after.stock).reduce((sum, number) => sum + number, 0) + coming.length >= stallSells(after))
      return after
    const [next] = forSale(village, after)
      .filter(({ id }) => whyNotSale(village, after, printer.id, id) === null)
      .toSorted((a, b) => count(a.id) - count(b.id) || b.sells - a.sells)
    if (next)
      after = startSale(village, after, printer.id, next.id, FOR_THE_STALL, beachFor(village, after, next))
  }
  return after
}

export function fillPrinters(village: Village, save: Save, kind: Kind): Save {
  return startForStall(village, startOrders(village, startJobs(village, save, kind)))
}

/** Parts for jobs, as many as there are hands for. What is for down the line waits for the next trip. */
function takeJobs(save: Save): Save {
  return save.shelf.filter(print => !print.for && !print.bench && !isForLater(print.part)).reduce((after, { part }) => pickUp(after, part), save)
}

const isPrinting = (save: Save) => ownPrinters(save).some(({ job }) => job)
const hasArmful = (save: Save) => save.shelf.filter(print => print.for).length >= Math.min(save.canCarry - save.carrying.length, ARMFUL)

/**
 * Everything there is to do here, in the order anybody would: hands first, then the printers, then the boxes. One parcel
 * by itself is left for the next trip, unless nothing else is on its way.
 */
export function workHere(village: Village, save: Save, kind: Kind): Save {
  const after = fillPrinters(village, takeJobs(save), kind)
  return hasArmful(after) || !isPrinting(after) ? boxUp(village, after) : after
}

/** How many prints were started between one save and the next. */
export const countStarted = (before: Save, after: Save) => idlePrinters(before).length - idlePrinters(after).length

/**
 * Whether it is worth walking over there. For somebody's part, always. For orders, once there is an armful to post or
 * half the printers are standing idle, or when nothing else is coming.
 */
export function isWorthGoing(village: Village, save: Save, kind: Kind): boolean {
  if (takeJobs(save) !== save || startJobs(village, save, kind) !== save)
    return true
  const hasRoom = save.carrying.length < save.canCarry
  if (hasRoom && hasArmful(save))
    return true
  const started = countStarted(save, fillPrinters(village, save, kind))
  if (isPrinting(save))
    return started >= ownPrinters(save).length * STANDING_IDLE
  return started > 0 || (hasRoom && save.shelf.some(print => print.for))
}

/** Prints of each plastic wanted for everything that is waiting to go on. */
export function plasticWanted(village: Village, save: Save, kind: Kind): Record<PlasticId, number> {
  const wanted: Record<PlasticId, number> = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
  for (const id of save.asked)
    wanted[plasticFor(village, kind, id)] += stillToPrint(village, save, id) * uses(find(village, id))
  for (const { item } of ordersToStart(save))
    wanted[salePlastic(village, save, item)] += uses(findItem(village, item))
  return wanted
}
