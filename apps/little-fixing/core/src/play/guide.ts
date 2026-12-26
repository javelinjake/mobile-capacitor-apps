import type { Goal } from '../places/route'
import type { RoomId } from '../places/types'
import type { PlaceId, Save, Village } from '../rules/types'
import type { JobState } from './job-state'
import { nextToSettle } from '../bench'
import { clockWords } from '../clock'
import { pounds } from '../money'
import { inASentence } from '../places/names'
import { ROOM_OF } from '../places/people'
import { rooms } from '../places/rooms'
import { standOf } from '../places/stands'
import { gearCosts, whyNotGear } from '../rules/buying'
import { BEDTIME, QUIET_FROM } from '../rules/calendar'
import { onTheStep } from '../rules/deliveries'
import { packsItself } from '../rules/helpers'
import { find } from '../rules/items'
import { asksToday, bigEnough, canGo, isForJob, pickUp, wantsAnother } from '../rules/jobs'
import { ownPrinters, printsOn } from '../rules/printers'
import { settleIt } from '../story/bench'
import { partWords } from '../story/parts'
import { isOrAre, untilWhen } from '../story/told'
import { lit, seen, today } from '../story/when'
import { jobState } from './job-state'
import { PARCEL_WAITING } from './ordering'
import { boxesToPrint, couldStartPlateWith, plateWith } from './plates'
import { isLastTramWaiting, noteWaiting, sceneAhead, starOf } from './scenes'
import { sleepsInUntil } from './sleeping-in'
import { counterOf, isPatIn, nextPlace, snag } from './snags'
import { isInReach, wantsYou } from './talk'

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

const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** The minute the first print of a job will be done. */
const readyAt = (save: Save, id: string) => save.minute + Math.min(...save.printers.flatMap(({ job }) => job && printsOn(job).some(isForJob(id)) ? [job.left] : []))

/** The next step of one job. */
export function nextFor(village: Village, save: Save, id: string): Next {
  const { thing, carry, where } = partWords[id]!
  const { who } = find(village, id)
  const itself: Goal = { room: ROOM_OF[id]!, thing: thingOf(id) }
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

/** The name in its room of the thing a part belongs to. */
export function thingOf(id: string): string {
  return rooms[ROOM_OF[id]!].things.find(({ use }) => use.kind === 'part' && use.part === id)!.id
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
  const state = jobState(save, id)
  return state === 'printing' || (state === 'laid' && !couldStartPlateWith(village, save, id)) || (state === 'measured' && snag(village, save, id) !== null) || (state === 'ready' && !hasHandFree(save, id))
}

const BED: Next = { words: 'Bed, whenever you like', to: { room: 'bedroom', thing: 'bed' } }

/**
 * The next thing to do. The job you asked to be shown comes first, then whatever is nearest to finished, then parcels,
 * then the next part of the story, then somebody who has something to ask, then what sells. Only a suggestion: nothing
 * waits for it. `here` is the room you are in, which only matters at night.
 */
export function guide(village: Village, save: Save, following: string | null = null, here: RoomId | null = null): Next {
  if (lit(village, save) && !seen('the-light')(village, save))
    return { words: 'Wait for the light', to: { who: 'Len' } }
  if (isLastTramWaiting(village, save))
    return { words: 'The last tram’s waiting', to: { room: 'harbour', thing: 'tram-stop' } }
  if (following && save.asked.includes(following))
    return nextFor(village, save, following)
  // The one night nobody wants to hear about boxes.
  if (today('lens-gear')(village, save))
    return BED
  const jobs = save.asked.filter(id => !isStuck(village, save, id)).sort((a, b) => ORDER.indexOf(jobState(save, a)) - ORDER.indexOf(jobState(save, b)))
  if (jobs[0])
    return nextFor(village, save, jobs[0])
  // They keep until the morning. Nobody is turned round on the way to bed for a parcel.
  const isLate = save.minute >= BEDTIME
  if (!isLate && save.carrying.some(print => print.for))
    return { words: isPatIn(village, save) ? 'Take the parcels to Pat' : 'Take the parcels to the post office', to: counterOf('Pat') }
  // Before anybody who is after a word: Bex wants the lighthouse handle while Ida is knocking at Pat’s, and "Shall we?" is
  // no good to anybody a day later.
  const ahead = sceneAhead(village, save)
  if (ahead)
    return { words: ahead.leads!, to: { who: starOf(ahead)! } }
  const somebody = asksToday(village, save).find(({ who }) => isInReach(village, save, who))
  if (somebody && !isLate)
    return { words: `${somebody.who} is after a word`, to: { who: somebody.who } }
  const note = noteWaiting(village, save)
  if (note)
    return { words: `There’s something at ${inASentence(rooms[note.rooms![0]!].name)}`, to: { who: starOf(note)! } }
  // One that is ready, with no hand free for it, is nowhere to send you.
  const stuck = save.asked.filter(id => jobState(save, id) !== 'ready').map(id => nextFor(village, save, id))
  return whileYouWait(village, save, stuck, isLate, here)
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
  const teller = wantsYou(village, save).find(who => isInReach(village, save, who) && (saving === null || !save.hasTicket))
  if (teller)
    return { words: `${teller} is after a word`, to: { who: teller } }
  // An empty day. There is nowhere to send you but bed, and that goes past all of them at once. What you are saving up for is
  // what the wait is about, so that is said before how long it is.
  const until = sleepsInUntil(village, save)
  const to = until ? BED.to : null
  if (saving)
    return { ...saving, to }
  if (isAllDoneHere)
    return { words: 'There’s more past the tram. Len has your ticket', to }
  return { words: until ? `Nobody needs you until ${untilWhen(save.day, until)}. There’s bed` : 'Nobody needs anything. Have a wander', to }
}
