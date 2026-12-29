import type { RoomId } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Next } from './guide'
import { inASentence } from '../places/names'
import { rooms } from '../places/rooms'
import { roomOf } from '../places/route'
import { BEDTIME } from '../rules/calendar'
import { isUnpacked, waitingAtHome } from '../rules/house'
import { isDone } from '../rules/items'
import { underWay } from '../rules/quests'
import { SAY_HELLO } from '../story/book'
import { lit, seen, today } from '../story/when'
import { toTheBigDay } from './big-days'
import { yetToSeeAtTheGate } from './book'
import { canGetTo, isDownTheLine, isNear, isOnThisSide } from './down-the-line'
import { guide, isFollowed, isStuck, nextFor, parcelsToPost, repairsIn } from './guide'
import { jobState } from './job-state'
import { hasInvitation, letterWaiting } from './letters'
import { lightWaiting } from './light'
import { yetToGreet } from './party'
import { isLastTramWaiting, noteWaiting, sceneAhead } from './scenes'
import { ranOutOf } from './snags'
import { callsForYou, isInReach, wantsYou } from './talk'
import { toTheStall } from './to-the-stall'

/** The line at the bottom for somebody finding their own way: how much there is to do, and never which of it to do first. */

/** Whoever has something to say to you, somewhere you can walk to, and whether or not it can wait. `here` is the room you are in, and nothing means home. */
export function whoElse(village: Village, save: Save, here: RoomId | null = null): Who[] {
  return wantsYou(village, save).filter(who => isInReach(village, save, who, here))
}

/** As many letters as fit on the two lines there are at the bottom. */
const TWO_LINES = 60

const some = (count: number, one: string, many: string) => count === 0 ? [] : [`${count} ${count === 1 ? one : many}`]

/** "3 things to mend, 1 printed, 1 side quest, 2 people after a word". */
function counted(village: Village, save: Save, here: RoomId | null): string {
  const isLate = save.minute >= BEDTIME
  const printed = save.asked.filter(id => jobState(save, id) === 'ready').length
  const people = isLate ? 0 : callsForYou(village, save).filter(who => isInReach(village, save, who, here)).length
  const repairs = repairsIn(village, save)
  const jobs = repairs.every(id => isStuck(village, save, id) || !canGetTo(village, save, here, nextFor(village, save, id).to)) ? 0 : repairs.length
  const quests = underWay(village, save).length
  // Bed is only ever offered: nobody has to go.
  const bed = isLate && jobs + quests > 0 ? ['or there’s bed'] : []
  const counts = [...some(jobs, 'thing to mend', 'things to mend'), ...jobs + quests > 0 && printed > 0 ? [`${printed} printed`] : [], ...some(quests, 'side quest', 'side quests'), ...some(people, 'person after a word', 'people after a word')]
  // With nothing at all to count, whatever is next says it better.
  if (counts.length === 0)
    return ''
  const yours = [...stallOpen(village, save, here), ...isLate ? [] : forYourself(village, save, here)]
  const withBed = (line: string[]) => [...line, ...bed].join(', ')
  return withBed(yours.reduce((line, more) => withBed([...line, more]).length <= TWO_LINES ? [...line, more] : line, counts))
}

/**
 * Your own table, in the few hours that it is out for: everything else there is to count will still be here afterwards. One
 * that is an hour away on the railcar is not something to do in passing, and it is on the calendar.
 */
function stallOpen(village: Village, save: Save, here: RoomId | null): string[] {
  const to = toTheStall(village, save, here)?.to
  return to && 'thing' in to && to.thing !== 'railcar' && isOnThisSide(village, save, here, to) ? ['your stall’s open'] : []
}

/**
 * After everything that is for somebody else, if there is room: what has broken in your own house, and what you are out of.
 * Not in the first month, when you have not finished moving in, nor from an hour down the line.
 */
function forYourself(village: Village, save: Save, here: RoomId | null): string[] {
  if (!isUnpacked(save) || isDownTheLine(here))
    return []
  const none = ranOutOf(village, save)
  return [...waitingAtHome(village, save) ? ['1 broken at home'] : [], ...none.length > 0 ? [`no ${none.join(' or ')} left`] : []]
}

/**
 * Where the next thing in your bag goes: the one for the room you are in, then for anywhere near, then in the order you
 * picked them up. Off for the day down the line, that is only worth saying about somewhere you can walk to. The parcels
 * keep until the morning.
 */
function inYourBag(village: Village, save: Save, here: RoomId | null): string | null {
  const parts = [...new Set(save.carrying.filter(print => !print.for).map(({ part }) => part))].filter(id => save.asked.includes(id))
  const parcels = save.minute >= BEDTIME ? null : parcelsToPost(village, save)
  const [next, ...rest] = [...parts.map(id => nextFor(village, save, id)), ...parcels ? [parcels] : []]
    .filter(({ to }) => !isDownTheLine(here) || isOnThisSide(village, save, here, to))
    .toSorted((a, b) => howFar(village, save, here, a) - howFar(village, save, here, b))
  if (!next)
    return null
  const more = `${next.words}. ${rest.length} more in your bag`
  return rest.length > 0 && more.length <= TWO_LINES ? more : next.words
}

/** In here, near here, a walk, an hour on the railcar, or nowhere you can take it today. */
function howFar(village: Village, save: Save, here: RoomId | null, { to }: Next): number {
  const there = to && roomOf(village, save, to, here ?? undefined)
  if (!there)
    return 4
  if (!isOnThisSide(village, save, here, to))
    return 3
  return there === here ? 0 : here && rooms[there].area === rooms[here].area ? 1 : 2
}

function glance(village: Village, save: Save, here: RoomId | null): string {
  const { words } = guide(village, save, null, here)
  const isTheNight = lit(village, save) && !seen('the-light')(village, save)
  if (isTheNight || isLastTramWaiting(village, save) || today('lens-gear')(village, save))
    return words
  // Everybody is in your house, and it is too many to name.
  const guests = yetToGreet(village, save, here).length
  if (guests > 0)
    return `Everybody’s here, ${guests} to say hello to`
  // The same at your gate, once Pat has counted it all up. They are gone by dinner time.
  if (yetToSeeAtTheGate(save).length > 0)
    return SAY_HELLO
  // On for an hour or three, once a year. Everything there is to count is still here afterwards.
  const bigDay = toTheBigDay(village, save)
  if (bigDay && isOnThisSide(village, save, here, bigDay.to))
    return bigDay.words
  // You picked it up yourself, so where it goes is what you want to know, and it comes before any news.
  const bag = inYourBag(village, save, here)
  if (bag)
    return bag
  // It is on your own mat, and it may well be about whatever is next.
  const letter = letterWaiting(save)
  if (letter && (here === null || rooms[here].area === 'home' || (hasInvitation(save) && !isDownTheLine(here))))
    return letter.words
  // News, and nobody in the village would tell you.
  const ahead = sceneAhead(village, save, here)
  if (ahead)
    return ahead.leads!
  const note = noteWaiting(village, save)
  if (note)
    return `There’s something at ${inASentence(rooms[note.rooms![0]!].name)}`
  const waiting = isNear(here, 'lighthouse') ? letter ?? lightWaiting(save) : null
  if (waiting)
    return waiting.words
  return counted(village, save, here) || words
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
