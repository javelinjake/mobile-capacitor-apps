import type { Finish, FinishId, PlasticId, Plate, Print, Save, Village } from './types'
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

/** "PLA", or "silk": what a thing or a plate is in, in the middle of a sentence. */
export const madeInWords = (village: Village, { plastic, finish }: Pick<Plate, 'plastic' | 'finish'>): string => finish ? finishCalled(village, finish).name.toLowerCase() : plastic

/** Prints left of what a plate is laid out in: the plastic, or the finish. */
export const printsLeft = (save: Pick<Save, 'spools' | 'finishes'>, { plastic, finish }: Pick<Plate, 'plastic' | 'finish'>): number => finish ? save.finishes[finish] : save.spools[plastic]

/** Prints of a finish, onto the rack. A whole spool, unless it says how many. */
export function addFinish(village: Village, save: Save, id: FinishId, prints = village.rules.finishes.printsInASpool): Save {
  return { ...save, finishes: { ...save.finishes, [id]: save.finishes[id] + prints } }
}

/** Some of the Beach on the rack came out lumpy, and that is what gets used first. */
export const isLumpyNow = ({ beach }: Pick<Save, 'beach'>, finish?: FinishId): boolean => finish === 'beach' && (beach.lumpy ?? 0) > 0

/** What a print takes off its spool. Something in a finish leaves the plain PLA alone. */
export function takenOff(village: Village, save: Save, { part, plastic, finish }: Print): Pick<Save, 'spools' | 'finishes' | 'beach'> {
  const amount = uses(findItem(village, part))
  if (!finish)
    return { spools: { ...save.spools, [plastic]: save.spools[plastic] - amount }, finishes: save.finishes, beach: save.beach }
  return { spools: save.spools, finishes: { ...save.finishes, [finish]: save.finishes[finish] - amount }, beach: finish === 'beach' ? lessLumpy(save.beach, amount) : save.beach }
}

/** Once the last of the lumps has gone there is nothing to keep about them. */
function lessLumpy({ lumpy = 0, ...beach }: Save['beach'], amount: number): Save['beach'] {
  return lumpy > amount ? { ...beach, lumpy: lumpy - amount } : beach
}

/** A thing for sale and the finish it is in, as the box for the stall keeps them: `dragon-eggs`, or `dragon-eggs in silk`. */
export interface Copy {
  item: string
  finish?: FinishId
  isLumpy?: true
}
const IN = ' in '
/** `dragon-eggs in beach, lumpy`. */
const LUMPY = ', lumpy'

export function copyKey({ item, finish, isLumpy }: Copy): string {
  return finish ? `${item}${IN}${finish}${isLumpy ? LUMPY : ''}` : item
}

/** The same for something on a printer or a shelf. Its picture goes by this name as well. */
export const printKey = ({ part, finish, isLumpy }: Pick<Print, 'part' | 'finish' | 'isLumpy'>): string => copyKey({ item: part, finish, isLumpy })

export function readCopy(key: string): Copy {
  const isLumpy = key.endsWith(LUMPY)
  const [item, finish] = (isLumpy ? key.slice(0, -LUMPY.length) : key).split(IN) as [string, FinishId | undefined]
  return finish ? { item, finish, ...(isLumpy ? { isLumpy } : {}) } : { item }
}

/** What goes on its ticket: a third more in a finish, in whole pounds. */
export function copySells(village: Village, { item, finish }: Copy): number {
  const { sells } = findItem(village, item)
  return finish ? Math.round(sells * (100 + village.rules.finishes.dearerBy) / 100) : sells
}

/** "Dragon eggs, silk", and "Dragon eggs, lumpy beach". */
export function copyName(village: Village, { item, finish, isLumpy }: Copy): string {
  const { name } = findItem(village, item)
  return finish ? `${name}, ${isLumpy ? 'lumpy ' : ''}${finishCalled(village, finish).name.toLowerCase()}` : name
}

/** How many of a thing are in the box for the stall, whatever they are in. */
export function countInTheBox(save: Save, item: string): number {
  return Object.entries(save.stock).reduce((sum, [key, count]) => readCopy(key).item === item ? sum + count : sum, 0)
}
