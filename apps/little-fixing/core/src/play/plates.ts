import type { Goal } from '../places/route'
import type { Laying } from '../rules/plates'
import type { Box, PlasticId, Plate, Printer, Save, Village } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { boxesToLay, stillToLay } from '../rules/boxes'
import { hasOneSpare, whyNotSpool } from '../rules/buying'
import { findItem, uses } from '../rules/items'
import { layOut, nextPlateFor, putBack, restOf, startPlate, whyNotPlate } from '../rules/plates'
import { ownPrinters, printsOn } from '../rules/printers'
import { isQuiet, whyNotSale } from '../rules/printing'
import { partWords } from '../story/parts'
import * as plates from '../story/plates'
import { isOrAre } from '../story/told'
import { isOnTheStep, onItsWay, PARCEL_WAITING } from './ordering'
import { counterOf, needsMore, PATS_SPARE } from './snags'

/** Plates and boxes, as the pages call them, and where they come in what to do next. */

const quietly = (save: Save): Outcome => ({ save, says: [] })
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** Laid out, on a page. The first of them goes straight on the printer you are at, and the rest wait their turn. */
export function platesLaid(village: Village, save: Save, layings: readonly Laying[], printer?: string): Outcome {
  const laid = layOut(village, save, layings)
  if (laid === save)
    return quietly(save)
  const first = laid.plates[save.plates.length]!
  const started = printer ? startPlate(village, laid, printer, first.id) : laid
  if (started === laid)
    return { save: laid, says: plates.laidOut(layings.length, 0) }
  return { save: started, says: plates.laidOut(layings.length, started.printers.find(({ id }) => id === printer)!.job!.left) }
}

/** One from the queue, on the printer you are at. */
export function plateStarted(village: Village, save: Save, printer: string, plateId: string): Outcome {
  const after = startPlate(village, save, printer, plateId)
  if (after === save)
    return quietly(save)
  const job = after.printers.find(({ id }) => id === printer)!.job!
  return { save: after, says: plates.started(printsOn(job).length, job.left) }
}

/** Off the queue, to lay out some other way. */
export const plateBack = (save: Save, plateId: string): Outcome => quietly(putBack(save, plateId))

const plateOf = (save: Save, id: string): Plate | undefined => save.plates.find(({ things }) => things.some(({ item, for: whoFor }) => item === id && whoFor === undefined))

/** Which of your printers could have this plate now, from the left. Less than nothing when none could. */
const slotFor = (village: Village, save: Save, plate: Plate) => ownPrinters(save).findIndex(({ id }) => whyNotPlate(village, save, id, plate) === null)

/** Whether the plate with this repair on it could go on a printer this minute. */
export function couldStartPlateWith(village: Village, save: Save, id: string): boolean {
  const plate = plateOf(save, id)
  return plate !== undefined && slotFor(village, save, plate) >= 0
}

/** What a repair on a plate you have laid out is waiting for: you, a printer, or more plastic. */
export function plateWith(village: Village, save: Save, id: string, workshop: (slot: number) => Goal): Next {
  const { carry } = partWords[id]!
  const plate = plateOf(save, id)!
  const slot = slotFor(village, save, plate)
  if (slot >= 0)
    return { words: `Start the plate with ${carry} on it`, to: workshop(slot) }
  const lacks = save.spools[plate.plastic] < plate.things.length ? needsMore(village, save, plate.plastic) : null
  return lacks ?? { words: `${capital(carry)} ${isOrAre(carry)} on a plate, waiting for a printer`, to: null }
}

/** Prints' worth of plastic for everything that is still to be laid out of a box. */
const plasticFor = (village: Village, save: Save, box: Box) => stillToLay(save, box).reduce((sum, item) => sum + uses(findItem(village, item)), 0)

/**
 * What there is to print that people have ordered: a plate you have laid out already, then a box to lay out, then the
 * plastic for either, which everybody knows.
 */
export function boxesToPrint(village: Village, save: Save, workshop: (slot: number) => Goal): Next | null {
  const own = ownPrinters(save)
  const next = own.findIndex(({ id }) => nextPlateFor(village, save, id))
  if (next >= 0)
    return { words: 'Start the next plate', to: workshop(next) }
  const boxes = boxesToLay(save)
  const lacking = new Set<PlasticId>(save.plates.filter(({ plastic, things }) => save.spools[plastic] < things.length).map(({ plastic }) => plastic))
  for (const box of boxes) {
    if (save.spools[box.plastic] < plasticFor(village, save, box)) {
      lacking.add(box.plastic)
      continue
    }
    const slot = own.findIndex(printer => couldStart(village, save, printer, box))
    if (slot >= 0)
      return { words: `${boxes.length} ${boxes.length === 1 ? 'box' : 'boxes'} to print`, to: workshop(slot) }
  }
  if ([...lacking].some(plastic => isOnTheStep(save, plastic)))
    return PARCEL_WAITING
  // Nothing to go out for when it is in the van already.
  const spool = village.plastics.find(({ id }) => lacking.has(id) && !onItsWay(save, id) && !whyNotSpool(village, save, id))
  if (spool)
    return { words: `You need more ${spool.id} for what you’ve sold`, to: counterOf(spool.soldBy) }
  return hasOneSpare(village, save) ? PATS_SPARE : null
}

/** Something in the box could go on this printer this minute: a plateful of it, or one big thing. */
function couldStart(village: Village, save: Save, printer: Printer, box: Box): boolean {
  if (restOf(village, save, box).length > 0)
    return !printer.job && !isQuiet(village, save)
  return stillToLay(save, box).some(item => whyNotSale(village, save, printer.id, item) === null)
}
