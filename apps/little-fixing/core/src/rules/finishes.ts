import type { Finish, FinishId, PlasticId, Print, Save, Village } from './types'
import { findItem, uses } from './items'

/**
 * Spools with a look of their own: silk, wood, glow and beach. Every one is PLA, there are only a few prints on each, and
 * none is ever for a repair, so nobody can use up something pretty on a thing that would crack. They are for what you sell
 * and what you give away.
 */

/** What a finish is made of. */
export const FINISHES_ARE: PlasticId = 'PLA'

export function finishCalled({ finishes }: Village, id: FinishId): Finish {
  return finishes.find(finish => finish.id === id)!
}

/** The ones with something left on them, in the order of the rack. */
export function finishesLeft({ finishes }: Village, save: Save): Finish[] {
  return finishes.filter(({ id }) => save.finishes[id] > 0)
}

/** Prints of a finish, onto the rack. A whole spool, unless it says how many. */
export function addFinish(village: Village, save: Save, id: FinishId, prints = village.rules.finishes.printsInASpool): Save {
  return { ...save, finishes: { ...save.finishes, [id]: save.finishes[id] + prints } }
}

/** What a print takes off its spool. Something in a finish leaves the plain PLA alone. */
export function takenOff(village: Village, save: Save, { part, plastic, finish }: Print): Pick<Save, 'spools' | 'finishes'> {
  const amount = uses(findItem(village, part))
  return finish
    ? { spools: save.spools, finishes: { ...save.finishes, [finish]: save.finishes[finish] - amount } }
    : { spools: { ...save.spools, [plastic]: save.spools[plastic] - amount }, finishes: save.finishes }
}

/** A thing for sale and the finish it is in, as the box for the stall keeps them: `dragon-eggs`, or `dragon-eggs in silk`. */
export interface Copy {
  item: string
  finish?: FinishId
}
const IN = ' in '

export function copyKey({ item, finish }: Copy): string {
  return finish ? `${item}${IN}${finish}` : item
}

/** The same for something on a printer or a shelf. Its picture goes by this name as well. */
export const printKey = ({ part, finish }: Pick<Print, 'part' | 'finish'>): string => copyKey({ item: part, finish })

export function readCopy(key: string): Copy {
  const [item, finish] = key.split(IN) as [string, FinishId | undefined]
  return finish ? { item, finish } : { item }
}

/** What goes on its ticket: a third more in a finish, in whole pounds. */
export function copySells(village: Village, { item, finish }: Copy): number {
  const { sells } = findItem(village, item)
  return finish ? Math.round(sells * (100 + village.rules.finishes.dearerBy) / 100) : sells
}

/** "Dragon eggs, silk". */
export function copyName(village: Village, { item, finish }: Copy): string {
  const { name } = findItem(village, item)
  return finish ? `${name}, ${finishCalled(village, finish).name.toLowerCase()}` : name
}

/** How many of a thing are in the box for the stall, whatever they are in. */
export function countInTheBox(save: Save, item: string): number {
  return Object.entries(save.stock).reduce((sum, [key, count]) => readCopy(key).item === item ? sum + count : sum, 0)
}
