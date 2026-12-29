import type { Goal } from '../places/route'
import type { RoomId } from '../places/types'
import type { Quest } from '../rules/quests'
import type { PlaceId, Save, Village } from '../rules/types'
import type { JobState } from './job-state'
import { nextToSettle } from '../bench'
import { clockWords } from '../clock'
import { pounds } from '../money'
import { isThere } from '../places/looking'
import { inASentence } from '../places/names'
import { ROOM_OF } from '../places/people'
import { rooms } from '../places/rooms'
import { standOf } from '../places/stands'
import { isFromAway } from '../rules/away'
import { gearCosts, whyNotGear } from '../rules/buying'
import { BEDTIME, QUIET_FROM } from '../rules/calendar'
import { onTheStep } from '../rules/deliveries'
import { packsItself } from '../rules/helpers'
import { isUnpacked, waitingAtHome } from '../rules/house'
import { find } from '../rules/items'
import { asksToday, bigEnough, canGo, isForJob, pickUp, wantsAnother } from '../rules/jobs'
import { FOR_THE_SKERRY, isWaitingForTheBoat } from '../rules/other-light'
import { isPartyTonight, PARTY } from '../rules/party'
import { ownPrinters, printsOn } from '../rules/printers'
import { findQuest, isUnderWay, questsToMention, stepOf, stepsDone, underWay } from '../rules/quests'
import { PARTY_OPENS } from '../rules/rewards'
import { settleIt } from '../story/bench'
import { partWords } from '../story/parts'
import { questWords } from '../story/quests'
import { isOrAre, onThatDay, untilWhen } from '../story/told'
import { lit, seen, today } from '../story/when'
import { capital } from '../words'
import { bigDayLater, toTheBigDay } from './big-days'
import { yetToSeeAtTheGate } from './book'
import { canGetTo, dayOut, goHome, isDownTheLine, isOnThisSide, itsRailcar, untilItGoes } from './down-the-line'
import { jobState } from './job-state'
import { kerbToday, toTakeApart } from './kerb'
import { hasInvitation, letterWaiting } from './letters'
import { lightWaiting } from './light'
import { PARCEL_WAITING } from './ordering'
import { yetToGreet } from './party'
import { planToSeeTo } from './plans'
import { boxesCanWait, boxesToPrint, couldStartPlateWith, plateWith } from './plates'
import { isLastTramWaiting, noteWaiting, sceneAhead, starOf } from './scenes'
import { isOnlyKerbDay, sleepsInUntil } from './sleeping-in'
import { smallThingAhead } from './small-things'
import { counterOf, isPatIn, nextPlace, snag, toTheCounter } from './snags'
import { isAnythingWaiting, isInReach, needsYou } from './talk'
import { toTheStall } from './to-the-stall'

/** What to do next, and where it is: the line at the bottom, the notebook, and the footprints. */

/** The room your printers are in. */
export const WORK_ROOM: Record<PlaceId, RoomId> = {
  'box-room': 'bedroom',
  'garage': 'garage',
  'shop': 'shop',
  'works-1': 'works',
  'works-2': 'works',
  'works-3': 'works',
}

export interface Next {
  words: string
  /** Nothing to walk to when all there is to do is wait. */
  to: Goal | null
}

/** The minute the first print of a job will be done. */
const readyAt = (save: Save, id: string) => save.minute + Math.min(...save.printers.flatMap(({ job }) => job && printsOn(job).some(isForJob(id)) ? [job.left] : []))

/** The next step of one job. */
export function nextFor(village: Village, save: Save, id: string): Next {
  const { thing, carry, where } = partWords[id]!
  const { who } = find(village, id)
  const itself: Goal = { room: ROOM_OF[id]!, thing: thingOf(id, save) }
  if (id === FOR_THE_SKERRY && isWaitingForTheBoat(save))
    return { words: 'There’s a boat coming on Saturday', to: null }
  if (id === FOR_THE_SKERRY && jobState(save, id) === 'held')
    return { words: `Take ${carry} down to the jetty`, to: { who } }
  if (isFromAway(id) && jobState(save, id) === 'held')
    return { words: `Post ${carry} at Pat’s`, to: counterOf('Pat') }
  switch (jobState(save, id)) {
    case 'held': return wantsAnother(village, save, id) ? { words: `Take ${carry} to ${who}`, to: { who } } : { words: `Fit ${carry}, ${where}`, to: itself }
    case 'asked': return { words: `Measure ${thing}, ${where}`, to: itself }
    case 'measured': return snag(village, save, id) ?? { words: beforeItPrints(village, save, id), to: { room: WORK_ROOM[save.place], thing: printerThing(save, find(village, id).big) } }
    case 'ready': {
      const { bench, printer } = save.shelf.find(isForJob(id))!
      const by = printer ? `printer-${standOf(save, ownPrinters(save).findIndex(one => one.id === printer))}` : 'shelf'
      return { words: `${capital(carry)} ${isOrAre(carry)} ready`, to: bench ? { room: bench, thing: 'bench' } : { room: WORK_ROOM[save.place], thing: by } }
    }
    case 'laid': return plateWith(village, save, id, slot => ({ room: WORK_ROOM[save.place], thing: `printer-${standOf(save, slot)}` }))
    case 'printing': return { words: `Printing ${carry}, ready at ${clockWords(readyAt(save, id))}`, to: null }
  }
}

/**
 * Measured, and either something is still to be settled about it, which is done at the printer as well, or it only wants
 * printing. Nobody has said a word about another one, so for that the line has to say who it is for.
 */
function beforeItPrints(village: Village, save: Save, id: string): string {
  const { carry } = partWords[id]!
  const skill = nextToSettle(village, save, id, 'before')
  if (skill)
    return settleIt[skill](carry)
  return wantsAnother(village, save, id) ? `Print ${carry} again, for ${find(village, id).who}` : `Print ${carry}`
}

/** The next step of a side quest: somebody to talk to, something to look at or pick up, or a part like any other. */
export function nextForQuest(village: Village, save: Save, quest: Quest): Next {
  const step = stepOf(save, quest)!
  if (step.kind === 'make')
    return nextFor(village, save, step.part)
  const words = questWords[quest.id]!.steps[stepsDone(save, quest.id) - 1]!
  const next = words.kind === 'make' ? '' : words.next
  if ('at' in step)
    return { words: next, to: { room: quest.things.find(({ id }) => id === step.at)!.room as RoomId, thing: step.at } }
  return { words: next, to: { who: step.kind === 'choose' ? quest.who : step.who ?? quest.who } }
}

/** What you asked to be shown is still there to be done: a job in the notebook, or a side quest. */
export function isFollowed(village: Village, save: Save, following: string | null): following is string {
  const quest = following === null ? null : findQuest(village, following)
  return following !== null && (save.asked.includes(following) || (quest !== null && isUnderWay(save, quest)))
}

/** What the step a side quest is on wants made. */
const isForAStep = (village: Village, save: Save, id: string) => underWay(village, save).map(quest => stepOf(save, quest)!).some(step => step.kind === 'make' && step.part === id)

/** The jobs in the notebook, without what a side quest is waiting for. One of its parts that cracked later on is a repair like any other. */
export const repairsIn = (village: Village, save: Save) => save.asked.filter(id => !isForAStep(village, save, id))

/** The name in its room of the thing a part belongs to. A shelf can be in one of two places, so it is the one that is there. */
export function thingOf(id: string, save?: Save): string {
  if (isFromAway(id))
    return 'mat'
  const things = rooms[ROOM_OF[id]!].things.filter(({ use }) => use.kind === 'part' && use.part === id)
  return (things.find(thing => save && isThere(save, thing)) ?? things[0]!).id
}

/** An idle printer that is big enough. */
function printerThing(save: Save, isBig: boolean): string {
  return `printer-${standOf(save, ownPrinters(save).findIndex(({ job, kind }) => !job && (!isBig || kind === 'large')))}`
}

/** The nearest to finished first. One that cannot be printed yet comes after anything else there is to do. */
const ORDER: JobState[] = ['held', 'ready', 'laid', 'asked', 'measured']

/** A parcel in each hand, and there is no picking up what is finished. */
const hasHandFree = (save: Save, id: string) => pickUp(save, id, save.shelf.find(isForJob(id))?.bench) !== save

/** Nothing to be done about it this minute. */
export function isStuck(village: Village, save: Save, id: string): boolean {
  if (id === FOR_THE_SKERRY && isWaitingForTheBoat(save))
    return true
  const state = jobState(save, id)
  return state === 'printing' || (state === 'laid' && !couldStartPlateWith(village, save, id)) || (state === 'measured' && snag(village, save, id) !== null) || (state === 'ready' && !hasHandFree(save, id))
}

/** What you are carrying that somebody has bought, and where it goes. */
export function parcelsToPost(village: Village, save: Save): Next | null {
  return save.carrying.some(print => print.for)
    ? { words: isPatIn(village, save) ? 'Take the parcels to Pat' : 'Take the parcels to the post office', to: counterOf('Pat') }
    : null
}

const BED: Next = { words: 'Bed, whenever you like', to: { room: 'bedroom', thing: 'bed' } }

/**
 * The next thing to do. The job you asked to be shown comes first, then a big day while it is on, then whatever is nearest to finished, then parcels,
 * then the next part of the story, then somebody who has something to ask, then a side quest you have said yes to, then
 * what sells, then somebody with a new one. Only a suggestion: nothing waits for it. `here` is the room you are in, which
 * matters at night, and down the line: whatever can be done without an hour on the railcar comes before anything that cannot.
 */
export function guide(village: Village, save: Save, following: string | null = null, here: RoomId | null = null): Next {
  if (lit(village, save) && !seen('the-light')(village, save))
    return { words: 'Wait for the light', to: { who: 'Len' } }
  if (isLastTramWaiting(village, save))
    return { words: 'The last tram’s waiting', to: { room: 'harbour', thing: 'tram-stop' } }
  if (isFollowed(village, save, following))
    return save.asked.includes(following) ? nextFor(village, save, following) : nextForQuest(village, save, findQuest(village, following)!)
  // It is your party, or your gate that they are all at. Everything else will still be broken in the morning.
  const [guest] = [...yetToGreet(village, save, here), ...yetToSeeAtTheGate(save)]
  if (guest)
    return { words: `Say hello to ${guest}`, to: { who: guest } }
  // The one night nobody wants to hear about boxes.
  if (today('lens-gear')(village, save))
    return BED
  // It is on for an hour or three, once a year, and everything else is still here afterwards.
  const bigDay = toTheBigDay(village, save)
  if (bigDay && isOnThisSide(village, save, here, bigDay.to))
    return bigDay
  // All that is left of it is an hour away, and there is something going there.
  if (bigDay && !isDownTheLine(here) && canGetTo(village, save, here, bigDay.to))
    return { ...bigDay, to: itsRailcar(here) }
  const jobs = repairsIn(village, save).filter(id => !isStuck(village, save, id)).sort((a, b) => ORDER.indexOf(jobState(save, a)) - ORDER.indexOf(jobState(save, b)))
  const nearJob = jobs.map(id => nextFor(village, save, id)).find(({ to }) => isOnThisSide(village, save, here, to))
  if (nearJob)
    return onTheWayOut(village, save, jobs, here) ?? nearJob
  // Before anybody who is after a word: Bex wants the lighthouse handle while Ida is knocking at Pat’s, and "Shall we?" is
  // no good to anybody a day later. And before going home from a village, or the clock would strike with nobody there.
  const ahead = sceneAhead(village, save, here)
  const next = ahead && { words: ahead.leads!, to: { who: starOf(ahead)! } }
  if (isDownTheLine(here))
    return next ?? askingHere(village, save, here) ?? toTheStall(village, save, here) ?? goHome(here)
  // They keep until the morning. Nobody is turned round on the way to bed for a parcel.
  const isLate = save.minute >= BEDTIME
  const parcels = isLate ? null : parcelsToPost(village, save)
  if (parcels)
    return parcels
  // You walk past it on the way out, and what is in it is often about whatever is next.
  const letter = letterWaiting(save)
  if (letter && (!next || here === null || rooms[here].area === 'home' || hasInvitation(save)))
    return letter
  if (next)
    return next
  const light = lightWaiting(save)
  if (light)
    return light
  const somebody = isLate ? null : askingHere(village, save, here)
  if (somebody)
    return somebody
  const note = noteWaiting(village, save)
  if (note)
    return { words: `There’s something at ${inASentence(rooms[note.rooms![0]!].name)}`, to: { who: starOf(note)! } }
  const quest = isLate ? undefined : underWay(village, save).find(one => canGetOn(village, save, one))
  if (quest)
    return nextForQuest(village, save, quest)
  const farJob = isLate ? undefined : jobs.map(id => nextFor(village, save, id)).find(({ to }) => canGetTo(village, save, here, to))
  if (farJob)
    return farJob
  // One that is ready, with no hand free for it, is nowhere to send you. Nor is anywhere the railcar has stopped going for today.
  const stuck = save.asked.filter(id => jobState(save, id) !== 'ready').map(id => nextFor(village, save, id)).map(next => canGetTo(village, save, here, next.to) ? next : untilItGoes(save))
  return whileYouWait(village, save, stuck, isLate, here)
}

/** You have one in your hand and there is another finished in the same room, so it is picked up as well: it may be a long way back for it. */
function onTheWayOut(village: Village, save: Save, jobs: string[], here: RoomId | null): Next | null {
  if (here !== WORK_ROOM[save.place] || !jobs.some(id => jobState(save, id) === 'held'))
    return null
  const another = jobs.filter(id => jobState(save, id) === 'ready').map(id => nextFor(village, save, id)).find(({ to }) => to && 'room' in to && to.room === here)
  return another ?? null
}

/** Something can be done about it now. */
function canGetOn(village: Village, save: Save, quest: Quest): boolean {
  const step = stepOf(save, quest)!
  return step.kind !== 'make' || !isStuck(village, save, step.part)
}

/** Somebody on this side of the line who has something to ask. */
function askingHere(village: Village, save: Save, here: RoomId | null): Next | null {
  const somebody = asksToday(village, save).find(({ who }) => isInReach(village, save, who, here))
  return somebody ? { words: `${somebody.who} is after a word`, to: { who: somebody.who } } : null
}

/** Something in your own house that you have heard go, and not looked at yet. */
function lookAtHome(village: Village, save: Save): Next | null {
  const id = waitingAtHome(village, save)
  return id ? { words: `Have a look at ${partWords[id]!.thing}, ${partWords[id]!.where}`, to: { room: ROOM_OF[id]!, thing: thingOf(id, save) } } : null
}

/** Nothing that anybody is waiting for can be done this minute, so whatever can: a snag to see to, what sells, or bed. */
function whileYouWait(village: Village, save: Save, stuck: Next[], isLate: boolean, here: RoomId | null): Next {
  const snags = stuck.find(({ to }) => to)
  if (snags)
    return snags
  const sold = isLate ? [] : save.shelf.filter(print => print.for)
  if (sold.length > 1 && save.canCarry === 1 && !whyNotGear(village, save, 'backpack'))
    return { words: `Pat sells backpacks, ${pounds(gearCosts(village, save, 'backpack'))}`, to: counterOf('Pat') }
  if (sold.length > 0)
    return { words: packsItself(village, save) ? 'Pick up the parcels' : 'Box up what you’ve sold', to: { room: WORK_ROOM[save.place], thing: 'shelf' } }
  if (!isLate && onTheStep(save).length > 0)
    return PARCEL_WAITING
  // Some to put on before bed is worth doing while you are beside the printers, and never worth going back to them for: one
  // or another of them comes free all evening. After ten it is only bed, though with its soft feet on a printer would let you.
  const boxes = save.minute < QUIET_FROM && boxesToPrint(village, save, slot => ({ room: WORK_ROOM[save.place], thing: `printer-${standOf(save, slot)}` }))
  if (boxes && (!isLate || (boxes.to && 'room' in boxes.to && boxes.to.room === here)))
    return boxes
  // Nothing that is only for fun hides Len holding out the ticket, which there is no getting on without.
  const first = save.hasTicket ? [] : needsYou(village, save).filter(who => isInReach(village, save, who))
  // Something to look at while a print is on, and nobody’s job. It is there for the day, and a favour keeps.
  const passing = isLate || first.includes('Len') ? null : kerbToday(save) ?? smallThingAhead(save) ?? (here === 'bedroom' ? toTakeApart(save) : null)
  if (passing)
    return passing
  // A new side quest is for when there is nothing better to do. Nobody who never wants one is told about it all day, or at
  // all once they have said so.
  const hasSomebodyFirst = first.length > 0
  const offered = isLate || hasSomebodyFirst ? undefined : questsToMention(village, save).find(({ who }) => isInReach(village, save, who))
  if (offered)
    return { words: `${offered.who} is after a word`, to: { who: offered.who } }
  // Open now, with something in the box, and no further than the pier. It shuts at ten, so it is worth being up for.
  const stall = toTheStall(village, save, here)
  if (stall?.to && isOnThisSide(village, save, here, stall.to))
    return stall
  // While you wait, once you have finished moving in: what has broken in your own house, and what you are out of. Nobody asked.
  const forYourself = isLate || !isUnpacked(save) || isDownTheLine(here) ? null : lookAtHome(village, save) ?? toTheCounter(village, save)
  if (forYourself)
    return forYourself
  // A print on its way is worth waiting up for until ten. One that takes longer has you nodding off on the lighthouse stairs.
  const [printing] = save.asked.filter(id => jobState(save, id) === 'printing')
  if (printing && !(isLate && readyAt(save, printing) >= QUIET_FROM))
    return nextFor(village, save, printing)
  if (isLate)
    return BED
  // Only while something is still to mend that takes the room: nobody needs bay three.
  const place = village.parts.some(part => !save.fitted[part.id] && !bigEnough(village, save, part.place)) ? nextPlace(village, save) : null
  if (stuck[0] ?? place?.to)
    return stuck[0] ?? place!
  // Everybody this side of the tram has all they need, and no number of nights or bigger places will change that.
  const isAllDoneHere = !save.hasTicket && village.parts.every(({ id, area }) => save.fitted[id] || !canGo(save, area))
  const saving = isAllDoneHere ? null : place
  // Not a job, only something to say. One of them is Len with the ticket, and there is no getting on without that. Once you
  // have it they keep while you are saving up, and are still better than being told that nobody needs anything.
  const teller = needsYou(village, save).find(who => isInReach(village, save, who) && (saving === null || !save.hasTicket))
  if (teller)
    return { words: `${teller} is after a word`, to: { who: teller } }
  // You heard it go, and nobody is going to ask. It is something to do, on a day when there is nothing else.
  const atHome = lookAtHome(village, save)
  if (atHome)
    return atHome
  // It is on later today. Any stall left by now is an hour down the line, and it comes round again a good deal sooner.
  const bigDayToCome = bigDayLater(save)
  if (bigDayToCome)
    return bigDayToCome
  if (stall)
    return stall
  // Not a day to go off on the railcar, and not one when nobody needs you.
  if (isPartyTonight(save) && !save.seen.includes(PARTY))
    return { words: `Everybody’s coming round at ${clockWords(PARTY_OPENS)}`, to: null }
  // An empty day at home. Down the line there is something to do, and it is a day out, with money in it.
  const out = dayOut(village, save, here)
  if (out)
    return out
  const inBits = toTakeApart(save)
  if (inBits && !saving && !isAllDoneHere)
    return inBits
  // Something for the village, which has all the time in the world.
  const plan = saving || isAllDoneHere ? null : planToSeeTo(save)
  if (plan)
    return plan
  // An empty day. There is nowhere to send you but bed, and that goes past all of them at once. What you are saving up for is
  // what the wait is about, so that is said before how long it is.
  const until = sleepsInUntil(village, save)
  const to = until ? BED.to : null
  if (saving)
    return { ...saving, to }
  if (isAllDoneHere)
    return { words: 'There’s more past the tram. Ask for your ticket at the stop', to: { room: 'street', thing: 'tram-stop' } }
  // Boxes keep for as long as you like, and so does anybody you have told that it can wait. They are still there, though.
  const later = boxesCanWait(village, save)
  if (later)
    return { ...later, to }
  const keeps = isAnythingWaiting(village, save, here)
  if (until && isOnlyKerbDay(village, save, until))
    return { words: `${keeps ? 'It’ll all keep' : 'Nobody needs you'}. It’s kerb day ${onThatDay(save.day, until)}. There’s bed`, to }
  if (until)
    return { words: `${keeps ? 'It’ll all keep' : 'Nobody needs you'} until ${untilWhen(save.day, until)}. There’s bed`, to }
  return { words: `${keeps ? 'It’ll all keep' : 'Nobody needs anything'}. Have a wander`, to }
}
