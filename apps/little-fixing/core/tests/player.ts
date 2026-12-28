import type { GearId, PlaceId, Printer, Save } from '../src/rules/types'
import { boxesToLay, stillToLay } from '../src/rules/boxes'
import { buyGear, buyPlace, buySpool, takeSpare, whyNotGear, whyNotPlace } from '../src/rules/buying'
import { passTime, sleep } from '../src/rules/day'
import { stallDay } from '../src/rules/haggling'
import { find, isDone, uses } from '../src/rules/items'
import { ask, asksToday, canGo, fit, giveTicket, measure, pickUp, stillToPrint } from '../src/rules/jobs'
import { boxUp, postParcels } from '../src/rules/parcels'
import { fillForMe, layOut, nextPlateFor, startPlate } from '../src/rules/plates'
import { startPrint, startSale } from '../src/rules/printing'
import { closeStall, stallIsOn } from '../src/rules/stall'
import { village } from '../src/rules/village'

/** Somebody sensible, playing with nothing but the rules and the £22 they start with. For the tests of the whole game. */

/** Village minutes to walk somewhere and do one thing there. */
const A_WALK = 15
const PLACES: PlaceId[] = ['garage', 'shop', 'works-1', 'works-2']

export interface Habits {
  /** What they buy, the first they can afford first. */
  wants: GearId[]
  /** Whether they buy the ticket when Len holds it out. */
  buysTicket: boolean
}
export const SENSIBLE: Habits = { wants: ['backpack', 'large-printer', 'bike', 'small-printer'], buysTicket: true }

const isIdle = (printer: Printer) => !printer.job && printer.kind !== 'travelling'
const plasticFor = (id: string) => find(village, id).plastic

/** Buys a spool if there are not enough prints left, or takes Pat's if there is no money either. */
function stockUp(save: Save, plastic: Save['shelf'][number]['plastic'], needs: number): Save {
  return save.spools[plastic] >= needs ? save : takeSpare(village, buySpool(village, save, plastic))
}

function printJobs(save: Save): Save {
  let after = save
  for (const id of save.asked.filter(job => stillToPrint(village, save, job) > 0)) {
    after = stockUp(after, plasticFor(id), uses(find(village, id)))
    for (const printer of after.printers.filter(isIdle)) {
      if (stillToPrint(village, after, id) > 0)
        after = startPrint(village, after, printer.id, id, plasticFor(id))
    }
  }
  return after
}

/** Every box is laid out with "Fill it for me", and whatever is in the queue goes on as soon as there is a printer for it. */
function printBoxes(save: Save): Save {
  let after = save
  for (const box of boxesToLay(save)) {
    const plates = fillForMe(village, after, box, box.isLarge ? 'large' : 'small')
    after = layOut(village, after, plates)
    // A big thing out of a box goes on a printer by itself.
    for (const item of stillToLay(after, box)) {
      for (const { id } of after.printers)
        after = startSale(village, stockUp(after, box.plastic, 3), id, item, box.id)
    }
  }
  for (const { plastic, things } of after.plates)
    after = stockUp(after, plastic, things.length)
  for (const { id } of save.printers) {
    const next = nextPlateFor(village, after, id)
    after = next ? startPlate(village, after, id, next.id) : after
  }
  return after
}

/** The next place first, and then whatever is on the list. */
function goShopping(save: Save, { wants }: Habits): Save {
  let after = save
  for (const place of PLACES) {
    if (whyNotPlace(village, after, place) === null)
      after = buyPlace(village, after, place)
  }
  for (const gear of wants) {
    const isEnough = gear === 'large-printer' && after.printers.filter(({ kind }) => kind === 'large').length >= 2
    if (!isEnough && whyNotGear(village, after, gear) === null && after.cash >= 60)
      after = buyGear(village, after, gear)
  }
  return after
}

/** One trip out, and everything there is to do on the way. */
function oneTrip(save: Save, habits: Habits): Save {
  let after = habits.buysTicket && isDone(village, save, 'tram-lever') ? giveTicket(save) : save
  for (const part of asksToday(village, after))
    after = measure(ask(village, after, part.id), part.id)
  after = printBoxes(printJobs(goShopping(after, habits)))
  if (stallIsOn(after))
    after = closeStall(village, after, stallDay(village, after), ['fifth-off', 'whose', 'ticket'])
  for (const { part } of after.shelf)
    after = pickUp(after, part)
  for (const { part } of after.carrying.filter(print => !print.for))
    after = fit(village, after, part, 0)
  if (canGo(after, 'street'))
    after = postParcels(boxUp(village, after))
  return passTime(village, after, A_WALK)
}

/** Plays until this is true, or for so many days. `after` is shown the village after every trip. */
export function play(start: Save, until: (save: Save) => boolean, days: number, habits = SENSIBLE, after?: (save: Save) => void): Save {
  let save = start
  while (!until(save) && save.day < days) {
    save = oneTrip(save, habits)
    after?.(save)
    if (save.minute >= 23 * 60)
      save = sleep(village, save)
  }
  return save
}
