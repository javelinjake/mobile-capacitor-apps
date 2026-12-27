import type { StallDay } from '../rules/haggling'
import type { Pitch } from '../rules/stall'
import type { Answer, BenchId, FinishId, GearId, PlaceId, PlasticId, Save, Village, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { buyGear, buyPlace, buySpool, takeSpare } from '../rules/buying'
import { madeInWords } from '../rules/finishes'
import { findItem } from '../rules/items'
import { giveTicket, measure } from '../rules/jobs'
import { startPrint, startSale } from '../rules/printing'
import { printsInASpool } from '../rules/rewards'
import { closeStall, pitchToday } from '../rules/stall'
import { isNextSpoolFree } from '../rules/stamp-card'
import { villages } from '../rules/villages'
import { partWords } from '../story/parts'
import * as told from '../story/told'
import { tell } from './outcome'
import { isPatIn } from './snags'
import { firstTime } from './waking'

/** Everything that is chosen on a page: the rule that runs, and what you are told. A thing that cannot happen says nothing. */

const quietly = (save: Save): Outcome => ({ save, says: [] })

/** Measured, on the page with the callipers. */
export function measured(save: Save, id: string): Outcome {
  return { save: measure(save, id), says: tell(partWords[id]!.measured) }
}

/** Printing for whoever asked. */
export function printJob(village: Village, save: Save, printer: string, part: string, plastic: PlasticId, bench?: BenchId): Outcome {
  return started(village, save, startPrint(village, save, printer, part, plastic, bench), printer)
}

/** Printing one copy to sell: something big out of a box, or anything for the stall, where it can be in a finish. */
export function printCopy(village: Village, save: Save, printer: string, item: string, whoFor: string, finish?: FinishId): Outcome {
  return started(village, save, startSale(village, save, printer, item, whoFor, finish), printer)
}

function started(village: Village, before: Save, after: Save, printer: string): Outcome {
  if (after === before)
    return quietly(before)
  const job = after.printers.find(({ id }) => id === printer)!.job!
  const { part, left, bench } = job
  const says = told.printStarted(findItem(village, part).name, madeInWords(village, job), left)
  // The bed is only any help when the printer is beside it.
  const hint = after.place === 'box-room' && !bench ? firstTime(after, 'bed') : quietly(after)
  return { save: hint.save, says: [...says, ...hint.says] }
}

export function spoolBought(village: Village, save: Save, plastic: PlasticId): Outcome {
  const after = buySpool(village, save, plastic)
  if (after === save)
    return quietly(save)
  return { save: after, says: isNextSpoolFree(village, save) ? told.spoolForACard(plastic) : told.spoolBought(plastic, printsInASpool(save)) }
}

/** Pat's one going spare. */
export function spareTaken(village: Village, save: Save): Outcome {
  const after = takeSpare(village, save)
  return after === save ? quietly(save) : { save: after, says: isPatIn(village, save) ? told.spare : told.spareLeftOut }
}

export function gearBought(village: Village, save: Save, id: GearId): Outcome {
  const after = buyGear(village, save, id)
  if (after === save)
    return quietly(save)
  const hint = id === 'travelling-printer' ? firstTime(after, 'bench') : quietly(after)
  return { save: hint.save, says: [...told.gearBought[id], ...hint.says] }
}

export function placeBought(village: Village, save: Save, id: PlaceId): Outcome {
  const after = buyPlace(village, save, id)
  return after === save || id === 'box-room' ? quietly(after) : { save: after, says: told.placeBought[id] }
}

/** Paid for in the store, or one you already had. */
export function ticketBought(save: Save): Outcome {
  if (save.hasTicket)
    return quietly(save)
  return firstTime(giveTicket(save), 'tram')
}

/** Whose side of the table it is as well: Bex on the pier, Pat on Pat’s own step, and the first person in a village for its own. */
export function whoIsAt(area: Pitch['area']): Who {
  if (area === 'street')
    return 'Pat'
  return villages.find(({ id }) => id === area)?.people[0] ?? 'Bex'
}

/** Who sees to today’s stall when you are not there. */
export const whoMinds = (save: Save): Who => whoIsAt(pitchToday(save)?.area ?? 'pier')

/** You opened the stall and never went back to it. Whoever minds it sees to the rest, and tells you what it all came to. */
export function stallPackedUp(village: Village, save: Save, evening: StallDay, answers: readonly Answer[]): Outcome {
  const after = closeStall(village, save, evening, answers)
  return after === save ? quietly(save) : { save: after, says: told.stallPacked(after.cash - save.cash, whoMinds(save)) }
}

/** The end of an evening at the stall. */
export function stallClosed(village: Village, save: Save, evening: StallDay, answers: readonly Answer[]): Outcome {
  return quietly(closeStall(village, save, evening, answers))
}
