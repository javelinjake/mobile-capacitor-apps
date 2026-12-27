import type { PlaceId, Printer, Save } from '../rules/types'
import { ownPrinters } from '../rules/printers'

/**
 * Which stand each printer is on. Anywhere but the works it is the order you bought them in. Each bay of the works has room
 * for one more than the last, and that one stands in the bay you have just paid for. A save from when there was room for
 * two dozen fills up the rest, a bay at a time, and only ever in bays it has bought.
 */

const IN_BAY_ONE = [0, 1, 2, 3, 4]
const FIRST_IN_BAY_TWO = 12
const FIRST_IN_BAY_THREE = 18
const EVERY_STAND = Array.from({ length: 24 }, (_, slot) => slot)

function filledUpFrom(first: number[]): number[] {
  return [...first, ...EVERY_STAND.filter(slot => !first.includes(slot))]
}

const ORDER: Partial<Record<PlaceId, number[]>> = {
  'works-2': filledUpFrom([...IN_BAY_ONE, FIRST_IN_BAY_TWO]),
  'works-3': filledUpFrom([...IN_BAY_ONE, FIRST_IN_BAY_TWO, FIRST_IN_BAY_THREE]),
}

/** The stand of the first printer you bought, the second, and so on. Less than nothing for one that is not there. */
export const standOf = (save: Pick<Save, 'place'>, index: number): number => ORDER[save.place]?.[index] ?? index

/** The printer on a stand, or nothing when it is empty. */
export function printerAt(save: Save, stand: number): Printer | undefined {
  return ownPrinters(save).find((_, index) => standOf(save, index) === stand)
}
