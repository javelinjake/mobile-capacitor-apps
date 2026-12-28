import type { PlasticId, Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { canSend, farPlace, hasWritten, isOnItsWay, sendPrinter, sentTo } from '../rules/sending'
import { hasPlansLeft } from './plans'

/** A printer for somebody else, for a player who would sooner see something than have money. They read what each place wants, and put that in and one more. */

/** Reading about a place, and choosing what goes with it. */
const AT_THE_MAP = 30
/** Kept back while there are village plans to pay for as well. */
const KEEPS = 300

const spoolsFor = (place: string): PlasticId[] => [farPlace(place)!.wants, farPlace(place)!.wants === 'PLA' ? 'PETG' : 'PLA']

/** Somewhere with none first, and then wherever has had the fewest. They save up for it, and never settle for somewhere nearer that has one. */
export function printerErrands(village: Village, save: Save, kind: Kind): Errand[] {
  if (!kind.sendsPrinters)
    return []
  const goes = (id: string) => sentTo(save, id).length
  const next = hasWritten(save).filter(({ id }) => !isOnItsWay(save, id)).toSorted((one, other) => goes(one.id) - goes(other.id))[0]
  if (!next || !canSend(village, save, next.id, spoolsFor(next.id)) || save.cash < next.costs + (hasPlansLeft(save, kind) ? KEEPS : 0))
    return []
  return [{ at: 'Pat', seconds: AT_THE_MAP, act: now => sendPrinter(village, now, next.id, spoolsFor(next.id), next.id), isRepair: true }]
}
