import type { Part, Save, Village } from './types'
import { isDone } from './items'
import { canFind } from './jobs'
import { village as theVillage } from './village'

/** Your own house, past the four jobs you start with: eight more things that go wrong over the year, and that nobody asks about. */

export const houseParts = ({ extras }: Village): Part[] => extras.filter(({ set }) => set === 'house')

const FROM = new Map(houseParts(theVillage).map(({ id, from = 1 }) => [id, from]))

/** Its day has come, so it is broken, or it was and you have seen to it. Until then there is nothing to see. */
export const hasComeRound = (save: Pick<Save, 'day'>, partId: string): boolean => save.day >= (FROM.get(partId) ?? 1)

const heard = (partId: string) => `heard-${partId}`

/** A drip, or a bang: whichever of them you have not been told about yet, one to a morning. It waits until you can do something about it. */
export function newsAtHome(village: Village, save: Save): string | null {
  return houseParts(village).find(({ id }) => canFind(village, save, id) && !save.seen.includes(heard(id)))?.id ?? null
}

/** You heard it. It is up to you now. */
export const hasHeard = (save: Save, partId: string): Save => ({ ...save, seen: [...save.seen, heard(partId)] })

/** Everything there is to hear, for a player who is only ever a list of errands. */
export const allHeard = (village: Village): string[] => houseParts(village).map(({ id }) => heard(id))

/** Broken, heard, and still not in the notebook: the oldest of them. */
export function waitingAtHome(village: Village, save: Save): string | null {
  return houseParts(village).find(({ id }) => save.seen.includes(heard(id)) && !isDone(village, save, id) && canFind(village, save, id))?.id ?? null
}
