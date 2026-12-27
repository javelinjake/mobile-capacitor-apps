import type { Plate, Printer, Save, Village, Who } from './types'
import { payFor } from './boxes'
import { DAY_STARTS, isDaytime } from './calendar'
import { createDice } from './dice'
import { countFitted, find } from './items'
import { bigEnough, fit, hasCracked, isForJob, stillToPrint } from './jobs'
import { startPlate, toSettleOn, whyNotPlate } from './plates'
import { ownPrinters } from './printers'
import { FOR_THE_STALL, hasStall } from './printing'
import { rules } from './village'
import { villageOf } from './villages'

/**
 * The people who join you, and what they do by themselves. Nobody is hired and nobody is paid: they ask. They take away
 * the walking, and never the choosing.
 */

/** As many as sell in one evening on the stall. */
export const STALL_SELLS = rules.stall.sells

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

/** What you have sold is taped up and labelled by the time you get there: Marta packs them, or the belt from the works does. */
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
  return joined.includes(isDay ? 'Bex' : 'Dev') ? startTheQueue(village, after) : after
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

/**
 * Bex by day and Dev by night: whatever you have laid out goes on as soon as there is a printer for it, in the order you
 * laid it. They never choose anything, so with nothing in the queue there is nothing for them to do. A plate that is
 * waiting for plastic, or for a bigger printer, holds up nobody behind it. Nor does one with a repair on it that has
 * something to settle at the bench: that is yours to do, and they leave it for you.
 */
function startTheQueue(village: Village, save: Save): Save {
  let after = save
  for (const plate of save.plates) {
    const printer = printerFor(village, after, plate)
    after = printer ? startPlate(village, after, printer.id, plate.id) : after
  }
  return after
}

/**
 * An idle one this plate can go on, and a small one first, so that a large printer is there for what needs it. While
 * something big is waiting to be printed, the last idle large one is left for that.
 */
function printerFor(village: Village, save: Save, plate: Plate): Printer | undefined {
  const could = ownPrinters(save).filter(({ id }) => whyNotPlate(village, save, id, plate) === null && toSettleOn(village, save, plate, id).length === 0)
  const small = could.find(({ kind }) => kind === 'small')
  const isBigWaiting = save.asked.some(id => find(village, id).big && stillToPrint(village, save, id) > 0)
  return small ?? (isBigWaiting && could.length < 2 ? undefined : could[0])
}

/**
 * Somebody will see to it that there is something in the box by the next stall: they are helping, and you have laid out a
 * plate with something on it for that, which they can put on by themselves as soon as a printer is free.
 */
export function fillsTheBox(village: Village, save: Save): boolean {
  if (!hasStall(save) || !helpers(village, save).some(who => who === 'Bex' || who === 'Dev'))
    return false
  const allFree = { ...save, minute: DAY_STARTS, printers: save.printers.map(printer => ({ ...printer, job: null })) }
  return save.plates.some(plate => plate.things.some(thing => thing.for === FOR_THE_STALL) && printerFor(village, allFree, plate) !== undefined)
}
