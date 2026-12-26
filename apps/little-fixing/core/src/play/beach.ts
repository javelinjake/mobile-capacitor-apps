import type { Neighbour } from '../places/looking'
import type { Use } from '../places/types'
import type { Tub } from '../rules/beach'
import type { Save } from '../rules/types'
import type { Outcome } from './outcome'
import { BITS_A_GO, canSort, lyingAt, pickUpFromBeach, windBeach } from '../rules/beach'
import { canGo } from '../rules/jobs'
import * as words from '../story/beach'

/** Picking things up off the sand, and the tubs at Dov’s. */

type WashedUp = Extract<Use, { kind: 'washed-up' }>

/** Said once, ever. */
function once(save: Save, id: string, says: Outcome['says']): Outcome {
  return save.seen.includes(id) ? { save, says: [] } : { save: { ...save, seen: [...save.seen, id] }, says }
}

export function washedUpLabel(save: Save, { beach, spot }: WashedUp): string {
  const washed = lyingAt(save, beach, spot)
  return washed && 'bit' in washed ? words.pickUpLabel(washed.bit) : words.FIND_LABEL
}

/** A bit goes in your bag without a word, because there are five of them. A find has something to say for itself. */
export function pickedUpFrom(save: Save, { beach, spot }: WashedUp): Outcome {
  const washed = lyingAt(save, beach, spot)
  const after = pickUpFromBeach(save, beach, spot)
  if (!washed || after === save)
    return { save, says: [] }
  if ('find' in washed) {
    const first = once(after, 'first-beach-find', words.firstFind)
    return { save: first.save, says: [...words.foundOnTheBeach(washed.find, after.finds[washed.find]!), ...first.says] }
  }
  const first = once(after, 'first-bit', words.firstBit)
  const isTen = canSort(after) && !canSort(save)
  return { save: first.save, says: [...first.says, ...(isTen ? words.tenBits(canGo(save, 'harbour')) : [])] }
}

export const tubsLabel = (save: Save): string => canSort(save) ? 'Sort what the tide left' : 'Look at the belt'

export function atTheTubs(save: Save, people: readonly Neighbour[]): Outcome {
  const isDovHere = people.some(({ who }) => who === 'Dov')
  if (!canSort(save))
    return { save, says: words.tubsWaiting(save.beach.bits, isDovHere) }
  return { ...once(save, 'first-sort', isDovHere ? words.firstSort : words.firstSortAlone), then: { kind: 'sorting' } }
}

/** All ten in a tub, and wound. It counts from the tenth, so nobody has to stay and watch it go round. */
export const beachWound = (save: Save, into: readonly Tub[]): Outcome => ({ save: windBeach(save, into), says: [] })

/** The page has shown how it came out, so there is only something to say about the first spool ever. */
export const afterWinding = (save: Save): Outcome => once(save, 'first-beach-spool', words.firstSpool)

/** How many more it takes before the belt will start. */
export const bitsToGo = ({ beach }: Pick<Save, 'beach'>): number => Math.max(0, BITS_A_GO - beach.bits)
