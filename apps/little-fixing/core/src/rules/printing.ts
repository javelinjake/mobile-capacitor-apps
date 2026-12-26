import type { Item } from './items'
import type { BenchId, FinishId, PlasticId, Print, Printer, Save, Village, VillageId, WhyNot } from './types'
import { cameOut } from '../bench/settling'
import { minutesLaid } from '../bench/way'
import { FOR_A_BIG_DAY, putByForTheDay, toMakeForADay } from './big-day-prints'
import { QUIET_FROM } from './calendar'
import { FINISHES_ARE, takenOff } from './finishes'
import { find, findItem, forSale, isDone, salePlastic, uses } from './items'
import { intoTheBox, isForJob, lifted } from './jobs'
import { rules } from './village'
import { stallsDownTheLine, villages } from './villages'

/** Starting a print, why one cannot start, and what comes off the printers when it is done. */

/** The longest print the travelling printer takes on, by what it would take at home. */
export const TRAVELLING_LIMIT = rules.printers.travellingLongest
const AT_HOME: Record<Exclude<BenchId, VillageId>, true> = { harbour: true, allotments: true, station: true, observatory: true }
/** Every workbench there is, one in each village as well. A save with a print on a bench that is not here will not open. */
export const BENCHES = [...Object.keys(AT_HOME), ...villages.map(({ id }) => id)] as BenchId[]
/** `Print.for` when it is for the Saturday box, and not for an order. */
export const FOR_THE_STALL = 'stall'

/** Village minutes this printer takes over a job. */
export function printMinutes(village: Village, printer: Printer, partId: string): number {
  const { minutes } = findItem(village, partId)
  return printer.kind === 'travelling' ? Math.ceil(minutes * village.rules.printers.travellingTakes / 100) : minutes
}

/** Village minutes for the next print of a job, laid the way you settled on at the bench. Props are more to print. */
export function jobMinutes(village: Village, save: Save, printer: Printer, partId: string): number {
  return minutesLaid(printMinutes(village, printer, partId), save.settled[partId]?.way)
}

/** Village minutes for a copy to sell. The old patterns from the works make it quicker. */
export function saleMinutes(village: Village, save: Save, item: string): number {
  const { minutes } = findItem(village, item)
  return isDone(village, save, 'pattern-drawer-pulls') ? Math.ceil(minutes - minutes * village.rules.helpers.patternsSave / 100) : minutes
}

/** No new prints after 10pm until the printer has soft feet. Ones already running finish. */
export function isQuiet(village: Village, save: Save): boolean {
  return save.minute >= QUIET_FROM && !isDone(village, save, 'printer-feet')
}

/**
 * The workbench the travelling printer is on. It stays there while it prints, and until you come back for what it made:
 * it is only ever on one.
 */
export function benchInUse(save: Save): BenchId | null {
  const running = save.printers.find(({ kind }) => kind === 'travelling')?.job
  return running?.bench ?? save.shelf.find(({ bench }) => bench)?.bench ?? null
}

/** The rest of `whyNot`, for a job and for a copy to sell alike. */
function whyNotOn(village: Village, save: Save, printer: Printer, item: Item, plastic: PlasticId, finish?: FinishId): WhyNot | null {
  if (printer.job)
    return 'busy'
  if (item.big && printer.kind !== 'large')
    return 'too-big'
  if ((finish ? save.finishes[finish] : save.spools[plastic]) < uses(item))
    return 'no-plastic'
  return isQuiet(village, save) ? 'quiet' : null
}

function printerCalled(save: Save, id: string): Printer {
  const printer = save.printers.find(candidate => candidate.id === id)
  if (!printer)
    throw new Error(`No printer called ${id}`)
  return printer
}

/**
 * Why this print cannot start, or null when it can. The travelling printer needs the `bench` you are standing at, and
 * without one everything is more than it can manage.
 */
export function whyNot(village: Village, save: Save, printerId: string, partId: string, plastic: PlasticId, bench?: BenchId): WhyNot | null {
  const part = find(village, partId)
  const printer = printerCalled(save, printerId)
  const isTravelling = printer.kind === 'travelling'
  if (printer.job || (isTravelling && bench && (benchInUse(save) ?? bench) !== bench))
    return 'busy'
  if (!save.measured.includes(partId))
    return 'not-measured'
  if (isTravelling !== (bench !== undefined) || (isTravelling && part.minutes > TRAVELLING_LIMIT))
    return 'too-big'
  return whyNotOn(village, save, printer, part, plastic)
}

/** What to tell the player for each reason. */
export const WHY_NOT_WORDS: Record<WhyNot, string> = {
  'busy': 'It’s busy with something already.',
  'not-measured': 'You haven’t measured it yet.',
  'too-big': 'That’s more than this printer can manage.',
  'no-plastic': 'There isn’t enough of that plastic left.',
  'quiet': 'Not after ten. It rattles through Bex’s wall.',
}

/** Prints it for whoever asked. What you settled at the bench goes with it, and is asked afresh for the next one. */
export function startPrint(village: Village, save: Save, printerId: string, partId: string, plastic: PlasticId, bench?: BenchId): Save {
  if (whyNot(village, save, printerId, partId, plastic, bench))
    return save
  const takes = jobMinutes(village, save, printerCalled(save, printerId), partId)
  const print: Print = { part: partId, plastic, ...(bench ? { bench } : {}), ...cameOut(village, save, partId, printerId) }
  const { [partId]: _, ...settled } = save.settled
  return start(village, { ...save, settled, printers: seenTo(save.printers, printerId, print) }, printerId, print, takes)
}

/** A printer is not new any more once somebody has seen to a first layer on it. */
function seenTo(printers: Printer[], printerId: string, { skills }: Print): Printer[] {
  if (!skills?.includes('layer'))
    return printers
  return printers.map((printer) => {
    const { isNew: _, ...used } = printer
    return printer.id === printerId ? used : printer
  })
}

/** Why a copy to sell cannot start on this printer. The travelling one is only for jobs, next to the job. */
export function whyNotSale(village: Village, save: Save, printerId: string, item: string, finish?: FinishId): WhyNot | null {
  const printer = printerCalled(save, printerId)
  if (printer.kind === 'travelling' && !printer.job)
    return 'too-big'
  return whyNotOn(village, save, printer, findItem(village, item), salePlastic(village, save, item), finish)
}

/** Only a copy for the stall, and only of something you make in PLA, which is what the finishes are. */
export function canHaveAFinish(village: Village, save: Save, item: string, whoFor: string): boolean {
  return whoFor === FOR_THE_STALL && salePlastic(village, save, item) === FINISHES_ARE
}

/**
 * Prints a copy to sell, in the plastic the first was made in: `whoFor` is an order's id, or `stall`. Only for an order
 * that nothing is being printed for, and only for the stall once there is one. `finish` is for something prettier. What you
 * make for a big day starts here too, with `big-day`: nobody pays for it, but nobody measured anything either.
 */
export function startSale(village: Village, save: Save, printerId: string, item: string, whoFor: string, finish?: FinishId): Save {
  const isWanted = whoFor === FOR_A_BIG_DAY
    ? toMakeForADay(save).some(({ id }) => id === item)
    : whoFor === FOR_THE_STALL
      ? hasStall(save) && forSale(village, save).some(({ id }) => id === item)
      : save.orders.some(order => order.id === whoFor && order.item === item) && orderStage(save, whoFor) === 'not-started'
  if (!isWanted || (finish && !canHaveAFinish(village, save, item, whoFor)) || whyNotSale(village, save, printerId, item, finish))
    return save
  return start(village, save, printerId, { part: item, plastic: salePlastic(village, save, item), for: whoFor, ...(finish ? { finish } : {}) }, saleMinutes(village, save, item))
}

/** What this printer made last, if nobody has taken it yet and it has not been asked for anything since. */
export function onTheBed(save: Save, printer: Printer): Print | undefined {
  return save.shelf.find(print => print.printer === printer.id)
}

/** Whatever was still lying on it goes on the shelf, to make room. */
function start(village: Village, save: Save, printerId: string, print: Print, takes: number): Save {
  return {
    ...save,
    shelf: save.shelf.map(made => made.printer === printerId ? lifted(made) : made),
    ...takenOff(village, save, print),
    printers: save.printers.map(printer => printer.id === printerId ? { ...printer, job: { ...print, left: takes, takes } } : printer),
  }
}

/** Your stall on the pier is up, and there is one every Saturday. */
export function hasPierStall(save: Save): boolean {
  return save.fitted['stall-pegs'] !== undefined
}

/** Somewhere to sell things from: on the pier, or down the line. What you put by goes in the one box either way. */
export function hasStall(save: Save): boolean {
  return hasPierStall(save) || stallsDownTheLine(save).length > 0
}

export type OrderStage = 'not-started' | 'printing' | 'ready' | 'with-you'

/** How far an order has got, for the order book. */
export function orderStage(save: Save, orderId: string): OrderStage {
  const isForIt = (print: Print) => print.for === orderId
  if (save.carrying.some(isForIt))
    return 'with-you'
  if (save.shelf.some(isForIt))
    return 'ready'
  return save.printers.some(({ job }) => job && isForIt(job)) ? 'printing' : 'not-started'
}

/** Moves every print on. Parts wait where they were made, orders on the shelf, and the ones for the stall go straight in its box. */
export function runPrinters(village: Village, save: Save, minutes: number): Save {
  if (save.printers.every(printer => !printer.job))
    return save
  const done: Print[] = []
  const printers = save.printers.map((printer) => {
    if (!printer.job)
      return printer
    const { left, takes, ...print } = printer.job
    if (left > minutes)
      return { ...printer, job: { ...printer.job, left: left - minutes } }
    // At a workbench, it is the bench that says where it is. Something sold goes to the shelf, which is where you box it up.
    done.push(print.bench || print.for ? print : { ...print, printer: printer.id })
    return { ...printer, job: null }
  })
  const after = putByForTheDay({ ...save, printers }, done)
  if (done.length === 0)
    return after
  // A second go at a job that has been finished since is a spare, and goes in the box as well.
  const isForTheBox = (print: Print) => print.for === FOR_THE_STALL || (isForJob(print.part)(print) && !save.asked.includes(print.part))
  const shelf = [...save.shelf, ...done.filter(print => !isForTheBox(print) && print.for !== FOR_A_BIG_DAY)]
  return intoTheBox(village, { ...after, shelf }, done.filter(isForTheBox))
}
