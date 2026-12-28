import type { Goal } from '../places/route'
import type { RoomId } from '../places/types'
import type { AreaId, Save, Village } from '../rules/types'
import type { Next } from './guide'
import { clockWords } from '../clock'
import { rooms } from '../places/rooms'
import { haltFor, roomOf } from '../places/route'
import { canGo } from '../rules/jobs'
import { canRide, hasBeenTo, isVillage, railcar, RAILCAR_HOME, railcarIsGoing, villages, whatIsNext } from '../rules/villages'
import { sceneAhead } from './scenes'

/**
 * Two sides to everything, once the railcar runs: where you are, and an hour away. The line at the bottom sees to this
 * side first, and never sends you to the other when nothing goes there.
 */

/** Which side you are on. Nowhere in particular is home. */
const haltHere = (here: RoomId | null) => haltFor(here ?? 'bedroom')

export const isDownTheLine = (here: RoomId | null) => haltHere(here) !== RAILCAR_HOME

/** Somewhere you can walk to from here. Nowhere to walk to counts as here. */
export function isOnThisSide(village: Village, save: Save, here: RoomId | null, goal: Goal | null): boolean {
  const there = goal && roomOf(village, save, goal, here ?? undefined)
  return !there || haltFor(there) === haltHere(here)
}

/** On this side, or on the other while something goes there. */
export function canGetTo(village: Village, save: Save, here: RoomId | null, goal: Goal | null): boolean {
  if (isOnThisSide(village, save, here, goal))
    return true
  return canRide(save, rooms[roomOf(village, save, goal!, here ?? undefined)!].area)
}

/** The railcar on this side of the line. */
export const itsRailcar = (here: RoomId | null): Goal => ({ room: haltHere(here), thing: 'railcar' })

/** Nothing left to do down there today. It goes whenever you are ready. */
export const goHome = (here: RoomId | null): Next => ({ words: 'The railcar’s waiting to take you home', to: itsRailcar(here) })

/** What a job down the line says on this side of it, out of hours. */
export function untilItGoes({ minute }: Pick<Save, 'minute'>): Next {
  return { words: `The railcar goes ${minute < railcar.from ? '' : 'again '}at ${clockWords(railcar.from)}`, to: null }
}

/** Most of an hour's walk from your printers to the yard. There is no sense setting off for one that will have gone. */
const WALK = 60

/** Anybody at the station already can catch the very last one. */
const isWorthSettingOff = ({ minute }: Pick<Save, 'minute'>, here: RoomId | null) => railcarIsGoing({ minute }) && (here === RAILCAR_HOME || railcarIsGoing({ minute: minute + WALK }))

/** Somewhere to go for the day, when they are all waiting for you or there is something to do that is not in your notebook yet. */
export function dayOut(village: Village, save: Save, here: RoomId | null): Next | null {
  const open = villages.filter(({ id }) => canGo(save, id))
  const waiting = open.find(({ id }) => sceneAhead(village, save, id))
  if (waiting && isWorthSettingOff(save, here))
    return { words: `They’re waiting for you at ${waiting.name}`, to: itsRailcar(null) }
  const next = open.find(one => whatIsNext(save, one).length > 0 && !whatIsNext(save, one).some(part => save.asked.includes(part)))
  if (!next || !isWorthSettingOff(save, here))
    return null
  return { words: hasBeenTo(save, next.id) ? `There’s more to mend at ${next.name}` : `The railcar goes to ${next.name}`, to: itsRailcar(null) }
}

/** Whether somebody there could be found from here without an hour on the railcar. */
export const isNear = (here: RoomId | null, area: AreaId) => (isVillage(area) ? area : RAILCAR_HOME) === haltHere(here)
