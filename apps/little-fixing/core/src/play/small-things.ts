import type { Thing } from '../places/types'
import type { Rattle, SmallThing } from '../rules/small-things'
import type { Save, Who } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { ROOM_OF } from '../places/people'
import { rooms } from '../places/rooms'
import { smallSpot } from '../places/small-things'
import { EVENING_FROM, finishSmallThing, hasTheFlask, isStillHot, pickUpBlown, smallThingToday, smallThingToMention, takeTheFlask, whatRattles } from '../rules/small-things'
import * as words from '../story/small-things'
import { quietly, tell } from './outcome'

/** The small things there are to see to from January to March: what A says it will do, what it does, and where they are for the line at the bottom. */

/** How many tiles from it still counts as right beside it, and as nearer. */
const [CLOSE, NEARER] = [3, 7]

const lookIn = (thing: Rattle, index: number): Thing => rooms[thing.room].things.find(({ id }) => id === thing.looks[index])!
/** Which of the things in the room this is, or -1. Two rooms can each have a clock, so it is the very same one. */
const whichLook = (thing: Rattle, pressed: Thing): number => thing.looks.findIndex((_, index) => lookIn(thing, index) === pressed)
/** The thing that is frozen, once you have something to pour on it. */
const isFrozen = (save: Save, thing: SmallThing, { use }: Thing) => thing.kind === 'warm' && use.kind === 'part' && use.part === thing.part && hasTheFlask(save)

/** What A does to something, today only. Null for everything else. */
export function smallThingLabel(save: Save, pressed: Thing): string | null {
  const today = smallThingToday(save)
  if (!today)
    return null
  if (isFrozen(save, today, pressed))
    return words.POUR_IT
  if (today.kind === 'rattle') {
    const index = whichLook(today, pressed)
    return index < 0 ? null : words.listenTo(words.rattles[today.id]!.names[index]!)
  }
  if (pressed.use.kind !== 'small')
    return null
  return today.kind === 'line' ? words.oneLines[today.id]!.label : words.PICK_IT_UP
}

/** A was pressed on one of them. */
export function pressSmallThing(save: Save, pressed: Thing): Outcome | null {
  const today = smallThingToday(save)
  if (!today)
    return null
  if (isFrozen(save, today, pressed)) {
    const { hot, cool } = words.warm[today.id]!
    return { save: finishSmallThing(save), says: tell(isStillHot(save) ? hot : cool) }
  }
  if (today.kind === 'rattle')
    return listened(save, today, whichLook(today, pressed))
  if (pressed.use.kind !== 'small')
    return null
  if (today.kind === 'line')
    return { save, says: [], then: { kind: 'one-line', thing: today.id } }
  return { save: pickUpBlown(save, pressed.use.spot), says: tell(words.blown[today.id]!.found[save.small.got.length]!) }
}

function listened(save: Save, thing: Rattle, index: number): Outcome | null {
  if (index < 0)
    return null
  const { names, mended } = words.rattles[thing.id]!
  const right = whatRattles(save, thing)
  if (index === right)
    return { save: finishSmallThing(save), says: tell(words.itIs(names[index]!), mended) }
  const { got } = save.small
  const [here, there] = [index, right].map(which => lookIn(thing, which).at[0]!) as [{ x: number, y: number }, { x: number, y: number }]
  const far = Math.hypot(here.x - there.x, here.y - there.y)
  const how = far <= CLOSE ? 'close' : far <= NEARER ? 'nearer' : 'far'
  return { save: got.includes(index) ? save : { ...save, small: { ...save.small, got: [...got, index] } }, says: tell(words.HEARD[how][index % 2]!) }
}

/** Whoever has something small for you now: a hot flask, or the evening free. */
export function hasSomethingSmall(save: Save): Who | null {
  const today = smallThingToday(save)
  if (today?.kind === 'warm')
    return hasTheFlask(save) ? null : today.from
  return today?.kind === 'evening' && save.minute >= EVENING_FROM ? today.who : null
}

export const smallTalkLabel = (save: Save, who: Who): string | null => hasSomethingSmall(save) === who && smallThingToday(save)!.kind === 'evening' ? words.spendTheEvening(who) : null

/** They hand over the flask, or sit you down. */
export function talkSmall(save: Save, who: Who): Outcome | null {
  if (hasSomethingSmall(save) !== who)
    return null
  const { id, kind } = smallThingToday(save)!
  if (kind === 'warm')
    return { save: takeTheFlask(save), says: [{ who, words: words.warm[id]!.gives }] }
  return { save, says: [{ who, words: words.evenings[id]!.hello }], then: { kind: 'evening', thing: id } }
}

/** On the page: the patch is covered, and what is said about it comes after. */
export const lineCovered = (save: Save): Outcome => smallThingToday(save)?.kind === 'line' ? { save: finishSmallThing(save), says: tell(words.oneLines[save.small.id!]!.done) } : quietly(save)

/** On the page: that was the last of them. */
export function eveningOver(save: Save): Outcome {
  const today = smallThingToday(save)
  return today?.kind === 'evening' ? { save: finishSmallThing(save), says: [{ who: today.who, words: words.evenings[today.id]!.bye }] } : quietly(save)
}

const frozenThing = (part: string) => rooms[ROOM_OF[part]!].things.find(({ use }) => use.kind === 'part' && use.part === part)!.id

/** For the line at the bottom. An evening is only said when it is one, and until then there is nowhere to walk to. */
export function smallThingAhead(save: Save): Next | null {
  const today = smallThingToMention(save)
  if (!today)
    return null
  const hint = words.hintFor(today.id)
  switch (today.kind) {
    case 'warm': return hasTheFlask(save) ? { words: words.warm[today.id]!.take, to: { room: ROOM_OF[today.part]!, thing: frozenThing(today.part) } } : { words: hint, to: { who: today.from } }
    case 'line': return { words: hint, to: { room: today.room, thing: today.id } }
    case 'evening': return save.minute >= EVENING_FROM ? { words: hint, to: { who: today.who } } : null
    case 'blown': return { words: hint, to: { room: today.room, thing: smallSpot(today.id, today.spots.findIndex((_, spot) => !save.small.got.includes(spot))) } }
    case 'rattle': return { words: hint, to: { room: today.room, thing: today.looks.find((_, index) => !save.small.got.includes(index))! } }
  }
}

/** The same while it is still only the afternoon, for when there is nothing else to say. */
export function eveningAhead(save: Save): Next | null {
  const today = smallThingToMention(save)
  return today?.kind === 'evening' && save.minute < EVENING_FROM ? { words: words.thisEvening(today.who), to: null } : null
}
