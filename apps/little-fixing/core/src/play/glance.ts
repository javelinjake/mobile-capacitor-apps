import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Next } from './guide'
import { inASentence } from '../places/names'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { BEDTIME } from '../rules/calendar'
import { isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { underWay } from '../rules/quests'
import { lit, seen, today } from '../story/when'
import { guide, isFollowed, isStuck, jobState, nextFor, repairsIn } from './guide'
import { isLastTramWaiting, noteWaiting, sceneAhead } from './scenes'
import { wantsYou } from './talk'

/** The line at the bottom for somebody finding their own way: how much there is to do, and never which of it to do first. */

/** Whoever has something to say to you, somewhere you can walk to. */
export function whoElse(village: Village, save: Save): Who[] {
  return wantsYou(village, save).filter((who) => {
    const place = whereIs(village, save, who)
    return place && canGo(save, rooms[place.room].area)
  })
}

const some = (count: number, one: string, many: string) => count === 0 ? [] : [`${count} ${count === 1 ? one : many}`]

/** "3 things to mend, 1 printed, 1 side quest, 2 people after a word". */
function counted(village: Village, save: Save): string {
  const isLate = save.minute >= BEDTIME
  const printed = save.asked.filter(id => jobState(save, id) === 'ready').length
  const people = isLate ? 0 : whoElse(village, save).length
  const repairs = repairsIn(village, save)
  const jobs = repairs.every(id => isStuck(village, save, id)) ? 0 : repairs.length
  const quests = underWay(village, save).length
  // Bed is only ever offered: nobody has to go.
  const bed = isLate && jobs + quests > 0 ? ['or there’s bed'] : []
  return [...some(jobs, 'thing to mend', 'things to mend'), ...jobs + quests > 0 && printed > 0 ? [`${printed} printed`] : [], ...some(quests, 'side quest', 'side quests'), ...some(people, 'person after a word', 'people after a word'), ...bed].join(', ')
}

function glance(village: Village, save: Save, here: RoomId | null): string {
  const { words } = guide(village, save, null, here)
  const isTheNight = lit(village, save) && !seen('the-light')(village, save)
  if (isTheNight || isLastTramWaiting(village, save) || today('lens-gear')(village, save))
    return words
  // News, and nobody in the village would tell you.
  const ahead = sceneAhead(village, save)
  if (ahead)
    return ahead.leads!
  const note = noteWaiting(village, save)
  if (note)
    return `There’s something at ${inASentence(rooms[note.rooms![0]!].name)}`
  // You chose this one yourself, back at the printer. All it does is say where it goes.
  const held = save.asked.filter(id => jobState(save, id) === 'held')
  if (held.length === 1)
    return nextFor(village, save, held[0]!).words
  return counted(village, save) || words
}

/**
 * What the line at the bottom says, and where the footprints lead. They lead on the first morning, when there is one way
 * out and one thing to do; to the job you asked to be shown; and all the time for anybody who has switched that on.
 * Otherwise there are none, and where you go is up to you.
 */
export function wayOn(village: Village, save: Save, { following, isLed, here }: { following: string | null, isLed: boolean, here: RoomId | null }): Next {
  if (isLed || isFollowed(village, save, following) || !isDone(village, save, 'gate-handle'))
    return guide(village, save, following, here)
  return { words: glance(village, save, here), to: null }
}
