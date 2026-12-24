import type { FieldResult } from '@ld/thatll-do-core'
import { clockWords, inWords, secondsWords, sheepWords, startWithWords } from '@/lib/words'

/** Everything the panel says when a field ends. */

/** "172 sheep in 38 seconds. That’s 8 quicker than last time." */
export function allHomeWords({ count, seconds, bestBefore }: FieldResult, noDusk: boolean): string {
  if (noDusk)
    return `All ${count} of them, in your own time.`
  const taken = `${sheepWords(count)} in ${secondsWords(seconds)}.`
  if (bestBefore === undefined)
    return taken
  const quicker = Math.round(bestBefore) - Math.round(seconds)
  if (quicker > 0)
    return `${taken} That’s ${quicker} quicker than your best.`
  return quicker === 0 ? `${taken} The same as your best.` : `${taken} Your best is ${clockWords(Math.round(bestBefore))}.`
}

/** "Three got left out overnight, so you’re down to 169." */
export function leftOutWords({ lost, flock, isNew }: Pick<FieldResult, 'lost' | 'flock' | 'isNew'>): string {
  const who = `${startWithWords(lost)} got left out overnight`
  return isNew ? `${who}, so you’re down to ${flock}.` : `${who}. This one’s only practice, so you’ve still got ${flock}.`
}

export function fetchedWords(strays: number, flock: number): string {
  const who = strays === 1 ? 'The neighbour found it' : strays === 2 ? 'The neighbour found them both' : `The neighbour found all ${inWords(strays)}`
  return `${who}. You’re back up to ${flock}.`
}

/** "Four lambs were born. You’ve got 176 sheep now." */
export function lambsWords(lambs: number, flock: number): string {
  return `${lambs === 1 ? 'A lamb was born' : `${startWithWords(lambs)} lambs were born`}. You’ve got ${flock} sheep now.`
}

/** What it takes, for somebody who did not make it. Nobody is lost by trying. */
export function tooManyWords({ count, lost }: Pick<FieldResult, 'count' | 'lost'>): string {
  const most = count - Math.ceil(count * 9 / 10)
  return `${lost} still out, and the most you can leave here is ${inWords(most)}. They’re all still yours, so have another go.`
}

/** When the next field is the Fell's first, and there are not enough of them. */
export function shutWords(flock: number): string {
  return `The Fell wants 200 sheep, and you’ve got ${flock}. Three stars at an old field bring lambs.`
}
