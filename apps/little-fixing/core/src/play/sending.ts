import type { PlasticId, Save, Village } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { canSend, hasWritten, isFarMapUp, sendPrinter } from '../rules/sending'
import { couldSend, farShort, printerFor, sendingWords } from '../story/sending'
import { quietly } from './outcome'

/** A printer for somebody else, at Pat’s map: what a press does, and what the line at the bottom has to say about it. */

const BEEN_TO_THE_MAP = 'been-far-map'

/** The first time you look at it is remembered, so nobody goes on sending you there. */
export function atTheFarMap(save: Save): Outcome {
  const seen = save.seen.includes(BEEN_TO_THE_MAP) ? save : { ...save, seen: [...save.seen, BEEN_TO_THE_MAP] }
  return { save: seen, says: [], then: { kind: 'far-map' } }
}

/** On the page: it is paid for, and Pat ties a bit of wool on the map. The page says so itself. */
export const printerSent = (village: Village, save: Save, place: string, spools: readonly PlasticId[]): Outcome => quietly(sendPrinter(village, save, place, spools, printerFor(place)))

/** Somewhere that you have the money for today, whatever you put in with it. */
function couldGoTo(village: Village, save: Save): string | null {
  const dearest = village.plastics.toSorted((one, other) => other.costs - one.costs)[0]!.id
  return hasWritten(save).find(({ id }) => canSend(village, save, id, [dearest]))?.id ?? null
}

/**
 * For the line at the bottom, on a day with nothing else in it: a map you have not been to see, and then the first of them
 * when you have the money. After one you know where the map is, and nobody mentions it again.
 */
export function printerToSend(village: Village, save: Save): Next | null {
  if (!isFarMapUp(save) || save.sent.length > 0)
    return null
  const to = { room: 'post-office' as const, thing: 'far-map' }
  if (!save.seen.includes(BEEN_TO_THE_MAP))
    return { words: sendingWords.newMap, to }
  const place = couldGoTo(village, save)
  return place ? { words: couldSend(farShort(place)), to } : null
}
