import type { OtherVillage, RoomId, Save, VillageId } from '@ld/little-fixing-core'
import type { Halt } from '@/game/ride'
import { canRide, clockWords, hasBeenTo, isAllPutRight, isVillageOpen, railcar, RAILCAR_HOME, railcarIsGoing, railcarRuns, rideTakes, rooms, sceneAhead, tallyOf, told, village, villages, villageStories } from '@ld/little-fixing-core'

/** The other end of the line, for the map and the railcar’s own page: every stop there is, and what you know about it. */
export interface OnTheLine {
  id: Halt
  name: string
  /** You are in it, indoors or out. */
  isHere: boolean
  /** You have got off there. Little Fixing counts. */
  hasBeen: boolean
  /** A line about it. It changes as you find out. */
  known: string
  /** Everybody there is waiting for you, and where. */
  waiting: string | null
  /** "3 of 11 mended", once you have been: put right, as everywhere else on the map. */
  mended: string | null
  /** There is nothing left to do there, and nobody waiting to say so. */
  isFinished: boolean
  /** Why the railcar will not go there now. Nothing when it will. */
  why: string | null
}

const HOME = { id: RAILCAR_HOME, name: 'Little Fixing', known: 'Home. The last one always waits for you.' } as const

/** What anybody can tell you about a village: nothing much, then the trouble it is in, then how it is these days. */
function knownOf(save: Save, one: OtherVillage): string {
  const { nobodyKnows, before, after } = villageStories[one.id].known
  if (!hasBeenTo(save, one.id))
    return nobodyKnows
  return isAllPutRight(village, save, one.id) ? after : before
}

/** "Everybody’s out by the clock tower." Said at both ends of the line, so that nobody goes home without it. */
function waitingAt(save: Save, id: VillageId): string | null {
  const leads = isVillageOpen(save, id) ? sceneAhead(village, save, id)?.leads : undefined
  return leads ? `${leads}.` : null
}

function whyNot(save: Save, id: VillageId): string | null {
  if (canRide(save, id))
    return null
  if (!isVillageOpen(save, id))
    return 'The railcar doesn’t stop there yet.'
  return railcarIsGoing(save) ? null : `The next one out is at ${clockWords(railcar.from)}.`
}

function mendedWords(save: Save, one: OtherVillage): string {
  const { done, of } = tallyOf(village, save, one.id)
  return done === of ? `All ${of} mended` : `${done} of ${of} mended`
}

/** Home first, and then down the line. Nobody has anything to say about it until the railcar is out from under its sheet. */
export function lineFor(save: Save, room: RoomId): OnTheLine[] {
  if (!railcarRuns(save))
    return []
  const { area } = rooms[room]
  const isAway = villages.some(({ id }) => id === area)
  return [
    { ...HOME, isHere: !isAway, hasBeen: true, waiting: null, mended: null, isFinished: false, why: null },
    ...villages.map((one): OnTheLine => {
      const hasBeen = hasBeenTo(save, one.id)
      const waiting = waitingAt(save, one.id)
      return { id: one.id, name: one.name, isHere: area === one.id, hasBeen, known: knownOf(save, one), waiting, isFinished: waiting === null && isAllPutRight(village, save, one.id), mended: hasBeen ? mendedWords(save, one) : null, why: whyNot(save, one.id) }
    }),
  ]
}

/** "1 hour each way. Out from 8:00am until 6:00pm, and home whenever you like." */
export function timetable(save: Save): string {
  return `${told.howLong(rideTakes(save))} each way. Out from ${clockWords(railcar.from)} until ${clockWords(railcar.until)}, and home whenever you like.`
}

/** Whether you are standing where it stops: the station, or the lane it goes to. */
export const isAtAStop = (room: RoomId): boolean => room === RAILCAR_HOME || villages.some(({ rooms: [outdoors] }) => outdoors === room)
