import type { Part, Save, Village } from './types'
import { DAYS_IN_A_MONTH } from './calendar'
import { isDone } from './items'
import { canFind, hasCracked } from './jobs'
import data from './sets.json'
import { village as theVillage } from './village'
import { weatherOn } from './weather'

/** Your own house, past the four jobs you start with: eight more things that go wrong over the year, and that nobody asks about. */

export const houseParts = ({ extras }: Village): Part[] => extras.filter(({ set }) => set === 'house')

const FROM = new Map(houseParts(theVillage).map(({ id, from = 1 }) => [id, from]))

/** Its day has come, so it is broken, or it was and you have seen to it. Until then there is nothing to see. */
export const hasComeRound = (save: Pick<Save, 'day'>, partId: string): boolean => save.day >= (FROM.get(partId) ?? 1)

/** You had not finished moving in, that first month: the airer, the ironing board and the airing cupboard are all out from June on. */
export const isUnpacked = ({ day }: Pick<Save, 'day'>): boolean => day > DAYS_IN_A_MONTH

const heard = (partId: string) => `heard-${partId}`

/** A drip, or a bang: whichever of them you have not been told about yet, one to a morning. It waits until you can do something about it. */
export function newsAtHome(village: Village, save: Save): string | null {
  return houseParts(village).find(({ id }) => canFind(village, save, id) && !save.seen.includes(heard(id)))?.id ?? null
}

/** You heard it. It is up to you now. */
export const hasHeard = (save: Save, partId: string): Save => ({ ...save, seen: [...save.seen, heard(partId)] })

/** You know something is wrong there, and nothing more: it is not in your notebook until you have had a look at it. */
export function isOnlyHeard(save: Save, partId: string): boolean {
  return save.seen.includes(heard(partId)) && !save.asked.includes(partId) && save.fitted[partId] === undefined
}

/** Everything there is to hear, for a player who is only ever a list of errands. */
export const allHeard = (village: Village): string[] => houseParts(village).map(({ id }) => heard(id))

/** Broken, heard, and still not in the notebook: the oldest of them. */
export function waitingAtHome(village: Village, save: Save): string | null {
  return houseParts(village).find(({ id }) => save.seen.includes(heard(id)) && canFind(village, save, id))?.id ?? null
}

const { cat } = data.gives
const FLAP = 'cat-flap-hinge'
/** No cat minds a bit of wind or fog. */
const STAYS_IN = ['rain', 'snow']

/**
 * With a flap that swings, the cat has the end of your bed from teatime until the middle of the morning, and all day when it
 * is wet. The rest of the time it is out at the front, where it always was: and all of the time, while the flap has cracked.
 */
export function isCatIn(save: Save): boolean {
  const swings = isDone(theVillage, save, FLAP) && !hasCracked(theVillage, save, FLAP)
  return swings && (save.minute < cat.out || save.minute >= cat.in || STAYS_IN.includes(weatherOn(save)))
}
