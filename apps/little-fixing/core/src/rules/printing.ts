import type { Item } from './items'
import type { BenchId, FinishId, Job, PlasticId, Print, Printer, Save, Village, WhyNot } from './types'
import { minutesStanding } from '../bench/plate'
import { cameOut } from '../bench/settling'
import { minutesLaid } from '../bench/way'
import { FOR_A_BIG_DAY, putByForTheDay, toMakeForADay } from './big-day-prints'
import { intoBoxes, stillToLay } from './boxes'
import { QUIET_FROM } from './calendar'
import { designsToPrint } from './designs'
import { FINISHES_ARE, isLumpyNow, takenOff } from './finishes'
import { blockOf, find, findItem, forSale, isDone, salePlastic, uses } from './items'
import { intoTheBox, isForJob, lifted } from './jobs'
import { onTheMill } from './mill-power'
import { intoYourBag, planItIsFor } from './plans'
import { benchInUse, printsOn } from './printers'
import { rules } from './village'
import { stallsDownTheLine } from './villages'

/** Starting a print, why one cannot start, and what comes off the printers when it is done. */

/** The longest print the travelling printer takes on, by what it would take at home. */
export const TRAVELLING_LIMIT = rules.printers.travellingLongest
/** `Print.for` when it is for the Saturday box, and not for one that somebody ordered. */
export const FOR_THE_STALL = 'stall'

/** Village minutes this printer takes over a job. */
export function printMinutes(village: Village, printer: Printer, partId: string): number {
  const { minutes } = findItem(village, partId)
  return printer.kind === 'travelling' ? Math.ceil(minutes * village.rules.printers.travellingTakes / 100) : minutes
}

/** Village minutes for the next print of a job, laid the way you settled on at the bench. Props are more to print, and so is a taller plate. */
export function jobMinutes(village: Village, save: Save, printer: Printer, partId: string): number {
  const { way, tall } = save.settled[partId] ?? {}
  return onTheMill(save, printer.id, minutesStanding(minutesLaid(printMinutes(village, printer, partId), way), find(village, partId), tall))
}

/** The old patterns from the works make anything you sell quicker, on a plate or by itself. */
export function withPatterns(village: Village, save: Save, minutes: number): number {
  return isDone(village, save, 'pattern-drawer-pulls') ? Math.ceil(minutes - minutes * village.rules.helpers.patternsSave / 100) : minutes
}

/** Village minutes for a copy to sell, on this printer when it is said which. */
export function saleMinutes(village: Village, save: Save, item: string, printerId?: string): number {
  return onTheMill(save, printerId, withPatterns(village, save, findItem(village, item).minutes))
}

/** No new prints after 10pm until the printer has soft feet. Ones already running finish. */
export function isQuiet(village: Village, save: Save): boolean {
  return save.minute >= QUIET_FROM && !isDone(village, save, 'printer-feet')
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

export function printerCalled(save: Save, id: string): Printer {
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
export function seenTo(printers: Printer[], printerId: string, { skills }: Print): Printer[] {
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

/** A big thing in somebody's box goes on a printer by itself, because there is no room for anything beside it. */
function isBigInABox(village: Village, save: Save, boxId: string, item: string) {
  return blockOf(village, item) === undefined && save.boxes.some(box => box.id === boxId && stillToLay(save, box).includes(item))
}

/**
 * Prints one copy to sell, by itself, in the plastic the first was made in. For your own box, or for the one somebody ordered,
 * called `whoFor` when it is a big thing: everything else in a box goes on a plate. `finish` is for something prettier. What
 * you make for a big day starts here too, with `big-day`: nobody pays for it, but nobody measured anything either.
 */
export function startSale(village: Village, save: Save, printerId: string, item: string, whoFor: string, finish?: FinishId): Save {
  const isWanted = whoFor === FOR_A_BIG_DAY
    ? toMakeForADay(save).some(({ id }) => id === item)
    : whoFor === FOR_THE_STALL
      ? sparesToPrint(village, save).some(({ id }) => id === item)
      : isBigInABox(village, save, whoFor, item)
  if (!isWanted || (finish && !canHaveAFinish(village, save, item, whoFor)) || whyNotSale(village, save, printerId, item, finish))
    return save
  return start(village, save, printerId, { part: item, plastic: salePlastic(village, save, item), for: whoFor, ...(finish ? { finish } : {}), ...(isLumpyNow(save, finish) ? { isLumpy: true } : {}) }, saleMinutes(village, save, item, printerId))
}

/** Whatever was still lying on it goes on the shelf, to make room. */
function start(village: Village, save: Save, printerId: string, print: Print, takes: number): Save {
  return { ...withJob(save, printerId, { ...print, left: takes, takes }), ...takenOff(village, save, print) }
}

/** The same, for whatever has just been put on it. Its plastic is somebody else's to see to. */
export function withJob(save: Save, printerId: string, job: Job): Save {
  return {
    ...save,
    shelf: save.shelf.map(made => made.printer === printerId ? lifted(made) : made),
    printers: save.printers.map(printer => printer.id === printerId ? { ...printer, job } : printer),
  }
}

/** Your stall on the pier is up, and there is one every Saturday. */
export function hasPierStall(save: Save): boolean {
  return save.fitted['stall-pegs'] !== undefined
}

/** Until then Pat lends you the step, so nobody waits for the pier. She says so on the Monday, so there is time to print something. */
export const hasStepStall = (save: Save): boolean => !hasPierStall(save) && save.day >= rules.stall.step.toldFrom

/** Somewhere to sell things from: on the pier, on Pat’s step, or down the line. What you put by goes in the one box whichever it is. */
export function hasStall(save: Save): boolean {
  return hasPierStall(save) || hasStepStall(save) || stallsDownTheLine(save).length > 0
}

/**
 * Everything you could print with nobody waiting for it, which goes in the box: your drawings, always, and whatever sells
 * once there is somewhere to sell it. Before that, only what somebody has asked for on the notice board.
 */
export function sparesToPrint(village: Village, save: Save): Item[] {
  const sells = forSale(village, save)
  return [...hasStall(save) ? sells : sells.filter(({ id }) => save.cards.some(card => card.item === id)), ...designsToPrint(village, save)]
}

/** A second go at a job that has been finished since is a spare, and goes in the box for the stall with the rest of them. */
const isForTheBox = (save: Save) => (print: Print) => print.for === FOR_THE_STALL || (isForJob(print.part)(print) && !save.asked.includes(print.part))

/**
 * Moves every print on. Parts wait where they were made, what somebody ordered goes in its own box, and the ones for the
 * stall go straight in that. What is for one of the village plans is in your bag until you pass the place.
 */
export function runPrinters(village: Village, save: Save, minutes: number): Save {
  if (save.printers.every(printer => !printer.job))
    return save
  const done: Print[] = []
  const printers = save.printers.map((printer) => {
    if (!printer.job)
      return printer
    if (printer.job.left > minutes)
      return { ...printer, job: { ...printer.job, left: printer.job.left - minutes } }
    // At a workbench, it is the bench that says where it is. By your own printers it lies on the one that made it.
    done.push(...printsOn(printer.job).map(print => print.bench || print.for ? print : { ...print, printer: printer.id }))
    return { ...printer, job: null }
  })
  const after = putByForTheDay({ ...save, printers }, done)
  if (done.length === 0)
    return after
  const spares = done.filter(isForTheBox(save))
  const jobs = done.filter(print => print.for === undefined && !spares.includes(print))
  const forPlans = done.filter(print => planItIsFor(print.for) !== null)
  const boxed = done.filter(print => ![...spares, ...jobs, ...forPlans].includes(print) && print.for !== FOR_A_BIG_DAY)
  return intoTheBox(village, intoBoxes(intoYourBag({ ...after, shelf: [...save.shelf, ...jobs] }, forPlans), boxed), spares)
}
