import type { Item } from '../rules/items'
import type { PlasticId, Save, Village } from '../rules/types'
import type { Kind } from './kinds'
import { plasticToFinish } from '../rules/boxes'
import { countInTheBox } from '../rules/finishes'
import { find, forSale, salePlastic, uses } from '../rules/items'
import { pickUp, stillToPrint } from '../rules/jobs'
import { boxUp } from '../rules/parcels'
import { ownPrinters, printing } from '../rules/printers'
import { canHaveAFinish, FOR_THE_STALL, hasStall, startSale, whyNotSale } from '../rules/printing'
import { stallSells } from '../rules/rewards'
import { startJob } from './bench'
import { startToGive } from './giving'
import { plasticFor } from './kinds'
import { boxesForPlans } from './plans'
import { boxesTheyDo, idlePrinters, printersForPlates, startBoxes, startForStall } from './plates'
import { isForLater } from './trips'

/** What the player does by their printers: take what is ready, put the next things on, and tape up the boxes. */

/** This much of the room standing idle is worth a walk by itself. */
const STANDING_IDLE = 0.5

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

/** Their own filament, for whatever can be made of it. It only does for the stall. */
function beachFor(village: Village, save: Save, item: Item): 'beach' | undefined {
  return save.finishes.beach >= uses(item) && canHaveAFinish(village, save, item.id, FOR_THE_STALL) ? 'beach' : undefined
}

/** One copy of something for the stall, on a printer with nothing better to do: whatever the box has fewest of, the dearest first. */
function startCopies(village: Village, save: Save): Save {
  let after = save
  for (const printer of hasStall(save) ? printersForPlates(village, save) : []) {
    const coming = printing(after).filter(print => print.for === FOR_THE_STALL).map(({ part }) => part)
    const count = (id: string) => countInTheBox(after, id) + coming.filter(part => part === id).length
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
  if (kind.onlyRepairs)
    return startJobs(village, save, kind)
  return startCopies(village, startForStall(village, startToGive(village, startBoxes(village, startJobs(village, save, kind), kind), kind), kind))
}

/** Parts for jobs, as many as there are hands for. What is for down the line waits for the next trip. */
function takeJobs(save: Save): Save {
  return save.shelf.filter(print => !print.for && !print.bench && !isForLater(print.part)).reduce((after, { part }) => pickUp(after, part), save)
}

const isPrinting = (save: Save) => ownPrinters(save).some(({ job }) => job)
/** One box is a good few things, and worth the walk. */
const hasParcel = (save: Save) => save.carrying.length < save.canCarry && save.shelf.some(print => print.for)

/**
 * Everything there is to do here, in the order anybody would: hands first, then the printers, then taping up the boxes.
 */
export function workHere(village: Village, save: Save, kind: Kind): Save {
  return boxUp(village, fillPrinters(village, takeJobs(save), kind))
}

/** How many prints were started between one save and the next. */
export const countStarted = (before: Save, after: Save) => idlePrinters(before).length - idlePrinters(after).length

/** How many plates were laid out in between: the ones started since, and the ones more in the queue. */
export function countLaid(before: Save, after: Save): number {
  const isOn = (save: Save, id: string) => save.printers.some(printer => printer.id === id && printer.job?.plate)
  return Math.max(0, after.printers.filter(({ id }) => isOn(after, id) && !isOn(before, id)).length + after.plates.length - before.plates.length)
}

/**
 * Whether it is worth walking over there. For somebody's part, always, and for a box to post. For something to sell, once
 * half the printers are standing idle, or when nothing else is coming.
 */
export function isWorthGoing(village: Village, save: Save, kind: Kind): boolean {
  if (takeJobs(save) !== save || startJobs(village, save, kind) !== save)
    return true
  if (hasParcel(save))
    return true
  const started = countStarted(save, fillPrinters(village, save, kind))
  if (isPrinting(save))
    return started >= ownPrinters(save).length * STANDING_IDLE
  return started > 0
}

const dearest = (village: Village, save: Save) => forSale(village, save).reduce((best, thing) => thing.sells > best.sells ? thing : best).id

/** Prints of each plastic wanted for everything that is waiting to go on. */
export function plasticWanted(village: Village, save: Save, kind: Kind): Record<PlasticId, number> {
  const wanted: Record<PlasticId, number> = { PLA: 0, PETG: 0, TPU: 0, ASA: 0, Nylon: 0 }
  for (const id of save.asked)
    wanted[plasticFor(village, kind, id)] += stillToPrint(village, save, id) * uses(find(village, id))
  for (const { plastic, finish, things } of save.plates)
    wanted[plastic] += finish ? 0 : things.length
  for (const box of [...boxesTheyDo(village, save, kind), ...boxesForPlans(save, kind)])
    wanted[box.plastic] += plasticToFinish(village, save, box)
  // With no box to fill the corners of, the stall is stocked with whatever sells for most.
  if (kind.plates === 'none' && !kind.onlyRepairs && hasStall(save))
    wanted[salePlastic(village, save, dearest(village, save))] += Math.max(0, stallSells(save) - Object.values(save.stock).reduce((sum, count) => sum + count, 0))
  return wanted
}
