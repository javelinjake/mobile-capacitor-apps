import type { RoomId } from '../places/types'
import type { Month } from './calendar'
import type { Save, Who } from './types'
import { bigDayIn } from './big-days'
import { isMonday, monthOf } from './calendar'
import { createDice } from './dice'
import { isAfterTheLight } from './other-light'
import numbers from './small-things.json'

/**
 * January to March, once the light is back. There is something small to see to every day that is not a big one: nobody’s
 * job, not a repair, and never the same kind of thing two days running. There are five kinds, and each is done in its own way:
 *
 * - `blown`: things you printed have blown about a place, and you go round and pick them up.
 * - `warm`: something you mended has frozen up. Somebody gives you a hot flask, and you walk it there.
 * - `line`: a page with a patch on it, to be covered in one line that never crosses itself, the way a printer does it.
 * - `evening`: somebody is thinking of one of the things you have made, and you guess which.
 * - `rattle`: something in a room is rattling, and you find it by ear.
 *
 * It is gone by the next morning, whether or not you did it, and nobody minds. What you have not had before comes first.
 */

export type SmallKind = 'blown' | 'warm' | 'line' | 'evening' | 'rattle'
type Spot = readonly [x: number, y: number]
interface Any { id: string, who: Who, months: readonly Month[] }
export interface Blown extends Any { kind: 'blown', room: RoomId, item: string, spots: readonly Spot[] }
export interface Warm extends Any { kind: 'warm', from: Who, part: string }
export interface Line extends Any { kind: 'line', room: RoomId, at: Spot, size: number, cells: number }
export interface Evening extends Any { kind: 'evening' }
export interface Rattle extends Any { kind: 'rattle', room: RoomId, looks: readonly string[] }
export type SmallThing = Blown | Warm | Line | Evening | Rattle

const months = numbers.months as Month[]
export const smallThings: readonly SmallThing[] = Object.entries(numbers.things).map(([id, thing]) => ({ id, months, ...thing }) as unknown as SmallThing)
export const smallThing = (id: string | null): SmallThing | undefined => smallThings.find(thing => thing.id === id)
/** How many of them the book asks for. A good few less than there are, because nobody has to be about every day. */
export const SMALL_THINGS_IN_THE_BOOK = numbers.forTheBook
/** The minute somebody is in for the evening. */
export const EVENING_FROM = numbers.eveningFrom

/** What a save keeps about them. */
export interface SmallThings {
  /** Today’s, or null on a day with none. */
  id: string | null
  /** The day it is for. */
  day: number
  /** How far you have got: the ones you have picked up, or listened to, by where they come in the list. One for having the flask. */
  got: number[]
  /** The minute you were given the flask. */
  since: number
  /** The last day each was there to be done, and the last day you did it. */
  came: Record<string, number>
  done: Record<string, number>
}
export const noSmallThings = (): SmallThings => ({ id: null, day: 0, got: [], since: 0, came: {}, done: {} })

type HasThem = Pick<Save, 'small' | 'day'>

/** Whether a day has one at all, as far as anybody can tell. */
export function isSmallThingDay(save: Pick<Save, 'day' | 'fitted' | 'seen'>, day: number): boolean {
  return isAfterTheLight(save) && months.includes(monthOf(day)) && bigDayIn(save, day) === null
}

/** Anything that has frozen up has to be something you mended. */
const isReady = (save: Pick<Save, 'fitted'>, thing: SmallThing) => thing.kind !== 'warm' || save.fitted[thing.part] !== undefined

/** Not of a kind that came in the last few days. */
function notLately(save: Save, apart: number): SmallThing[] {
  const { came } = save.small
  const lately = new Set(smallThings.filter(({ id }) => came[id] !== undefined && save.day - came[id] <= apart).map(({ kind }) => kind))
  return smallThings.filter(thing => thing.months.includes(monthOf(save.day)) && isReady(save, thing) && !lately.has(thing.kind))
}

/**
 * Which it is this morning. Something you have never had, of a kind that has not come for a couple of days, or failing that
 * since yesterday. Once there is nothing new left it is whatever has been longest away. Ice is only for some months, so a
 * kind that will not keep is likelier to come up than one that will.
 */
export function pickSmallThing(save: Save): SmallThing | null {
  if (!isSmallThingDay(save, save.day))
    return null
  const { came } = save.small
  const [spaced, rested] = [notLately(save, numbers.apart), notLately(save, 1)]
  const isNew = ({ id }: SmallThing) => came[id] === undefined
  const could = [spaced.filter(isNew), rested.filter(isNew), spaced, rested].find(some => some.length > 0)
  if (!could)
    return null
  const longest = Math.min(...could.map(({ id }) => came[id] ?? 0))
  const waiting = could.filter(({ id }) => (came[id] ?? 0) === longest)
  const dice = createDice(save, 'small-thing')
  // The kind first, and then which. The more there are left of a kind the likelier it is, so none of them is left over to be all there is.
  const kinds = [...new Set(waiting.map(({ kind }) => kind))]
  const left = (kind: SmallKind) => waiting.filter(thing => thing.kind === kind)
  const keeps = (kind: SmallKind) => left(kind).every(thing => thing.months.length === months.length)
  const kind = kinds[dice.weighted(kinds.map(one => left(one).length ** 2 * (keeps(one) ? 1 : numbers.sooner)))]!
  return dice.pick(left(kind))
}

/** What a morning brings. Yesterday’s is gone, done or not. */
export function smallThingComes(save: Save): Save {
  const thing = pickSmallThing(save)
  if (!thing && save.small.id === null)
    return save
  const { came, done } = save.small
  return { ...save, small: { id: thing?.id ?? null, day: save.day, got: [], since: 0, came: thing ? { ...came, [thing.id]: save.day } : came, done } }
}

const isDoneOn = ({ small }: Pick<Save, 'small'>, id: string, day: number) => small.done[id] === day

/** Today’s, until you have done it. */
export function smallThingToday(save: HasThem): SmallThing | null {
  const { id, day } = save.small
  return id !== null && day === save.day && !isDoneOn(save, id, day) ? smallThing(id) ?? null : null
}

/** Today’s, if it is this one and there is something to do about it. */
export const isOnToday = (save: HasThem, id: string): boolean => smallThingToday(save)?.id === id

/**
 * Today’s, if it is worth a word at the bottom. Somebody who has let the last few go by would sooner be left
 * alone: they hear about the one on a Monday, and the rest are there to be come across. Doing any of them starts it again.
 */
export function smallThingToMention(save: HasThem): SmallThing | null {
  const { came, done } = save.small
  const since = Math.max(save.day - numbers.lately, 0, ...Object.values(done))
  const letGo = Object.values(came).filter(day => day > since && day < save.day).length
  return letGo < numbers.letGoBy || isMonday(save.day) ? smallThingToday(save) : null
}

/** The one you did on a day. */
export const smallThingDoneOn = (save: Pick<Save, 'small'>, day: number): SmallThing | null => smallThings.find(({ id }) => isDoneOn(save, id, day)) ?? null

/** How many different ones you have done. */
export const smallThingsDone = ({ small }: Pick<Save, 'small'>): number => smallThings.filter(({ id }) => small.done[id] !== undefined).length

/** It is done, whatever was left of it. */
export function finishSmallThing(save: Save): Save {
  const thing = smallThingToday(save)
  return thing ? { ...save, small: { ...save.small, done: { ...save.small.done, [thing.id]: save.day } } } : save
}

/** One more of them picked up, and the last one finishes it. The very same save when that one is not there. */
export function pickUpBlown(save: Save, spot: number): Save {
  const thing = smallThingToday(save)
  if (thing?.kind !== 'blown' || !thing.spots[spot] || save.small.got.includes(spot))
    return save
  const got = [...save.small.got, spot]
  const after = { ...save, small: { ...save.small, got } }
  return got.length === thing.spots.length ? finishSmallThing(after) : after
}

/** Whether you have the flask with you. */
export const hasTheFlask = (save: HasThem): boolean => smallThingToday(save)?.kind === 'warm' && save.small.got.length > 0

export function takeTheFlask(save: Save): Save {
  return smallThingToday(save)?.kind !== 'warm' || hasTheFlask(save) ? save : { ...save, small: { ...save.small, got: [0], since: save.minute } }
}

/** It does the job hot or not. Hot, it is quicker, and there is some left. */
export const isStillHot = (save: Pick<Save, 'small' | 'minute'>): boolean => save.minute - save.small.since <= numbers.staysHot

/** What is rattling, by where it comes in the list. It is the same all day. */
export function whatRattles(save: Pick<Save, 'seed' | 'day'>, { id, looks }: Rattle): number {
  return createDice(save, `rattle-${id}`).int(0, looks.length - 1)
}
