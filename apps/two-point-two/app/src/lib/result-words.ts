import type { Go, Hands, Parts, Save } from '@ld/two-point-two-core'
import { GOOD_LINES, lineFor, slowestPart, tableFor, totalOf, TWO_POINT_TWO } from '@ld/two-point-two-core'
import { inWords, roomWords, timeWords } from './words'

/** What to say about a time, best news first. `date` is the day it was for, if it was not practice. */
export function lineForTime(save: Save, hands: Hands, parts: Parts, date?: string): string {
  const time = totalOf(parts)
  const { best } = save.times[hands]
  const table = date === undefined ? [] : tableFor(save, date, hands)
  const place = table.findIndex(({ isYou }) => isYou) + 1
  if (table.length > 1 && place === 1)
    return 'Fastest of everyone you know'
  if (best !== undefined && time <= best)
    return save.times[hands].goes === 1 ? 'That’s one to beat' : 'Your best ever'
  if (time < TWO_POINT_TWO)
    return lineFor(GOOD_LINES, time)
  if (table.length > 1)
    return `${place === table.length ? 'Last' : `Number ${inWords(place)}`} of ${inWords(table.length)}, so far`
  return best === undefined ? 'That’s a stop' : `${timeWords(time - best)} off your best`
}

/** "The tyre swap still has a tenth in it.", if there is one worth going after. */
export function roomIn(parts: Parts, bests: Parts | undefined, go: Go): string | undefined {
  const slowest = slowestPart(parts, bests, go)
  return slowest && roomWords(slowest.job, slowest.gap)
}

/** Who the send button is for: the one mate they play against, or whoever they like. */
export function sendWords({ mates }: Save): string {
  const names = new Set(Object.values(mates).flat().map(({ name }) => name))
  if (names.size === 0)
    return 'Send it to a mate'
  return names.size === 1 ? `Send it to ${[...names][0]}` : 'Send it round'
}
