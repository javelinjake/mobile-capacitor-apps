import type { PlasticId, Save } from './types'
import { rules } from './village'

/**
 * What the handheld itself is printed in. Sand is yours from the start. The rest are earned by playing, and never sold:
 * these by printing, and four more by filling in the book (`book.ts`).
 */

export type ShellId = 'sand' | 'sea' | 'coral' | 'leaf' | 'night'

const PRINTED_IN: Record<ShellId, PlasticId> = { sand: 'PLA', sea: 'PETG', coral: 'TPU', leaf: 'ASA', night: 'Nylon' }

/** Things fitted in a plastic before you can print a shell in it. */
export const SHELL_TAKES = rules.shells.partsForOne

export interface Shell {
  id: ShellId
  plastic: PlasticId
  /** Things fitted in that plastic so far, and no more than it takes. */
  fitted: number
  isYours: boolean
}

const mark = (id: ShellId) => `shell-${id}`

/** All five, in the order they are shown. */
export function shells(save: Save): Shell[] {
  return (Object.keys(PRINTED_IN) as ShellId[]).map((id) => {
    const plastic = PRINTED_IN[id]
    const fitted = Object.values(save.fitted).filter(part => part.plastic === plastic).length
    const isYours = id === 'sand' || fitted >= SHELL_TAKES || save.seen.includes(mark(id))
    return { id, plastic, fitted: Math.min(fitted, SHELL_TAKES), isYours }
  })
}

/** The ones you can wear. */
export function shellsEarned(save: Save): ShellId[] {
  return shells(save).filter(({ isYours }) => isYours).map(({ id }) => id)
}

/**
 * Writes down every shell you have earned, so it is yours for good: a wrong plastic counts until it cracks, and mending it
 * in the right one would otherwise take the shell away again. The very same save when there is nothing new.
 */
export function keepShells(save: Save): Save {
  const earned = shellsEarned(save).filter(id => id !== 'sand' && !save.seen.includes(mark(id)))
  return earned.length === 0 ? save : { ...save, seen: [...save.seen, ...earned.map(mark)] }
}
