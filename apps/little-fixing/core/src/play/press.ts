import type { Neighbour, Target } from '../places/looking'
import type { Door, Thing } from '../places/types'
import type { BenchId, Part, Print, Printer, Save, Seller, Village, VillageId } from '../rules/types'
import type { Outcome } from './outcome'
import { clockWords } from '../clock'
import { doorName } from '../places/looking'
import { inASentence } from '../places/names'
import { saysToday } from '../places/saying'
import { printerAt } from '../places/stands'
import { letterFor, postAway, toPostAway } from '../rules/away'
import { BEDTIME } from '../rules/calendar'
import { packsItself } from '../rules/helpers'
import { countFitted, find, isDone } from '../rules/items'
import { fit, isForJob, measure, pickUp, wantsAnother } from '../rules/jobs'
import { canPutRight } from '../rules/kerb'
import { boxUp, postParcels } from '../rules/parcels'
import { openPitch, pitchToday } from '../rules/stall'
import { railcarRuns, villageCalled } from '../rules/villages'
import { placeCalled } from '../story/away'
import { propsOff, wentWrong } from '../story/bench-more'
import { goesBackwards } from '../story/mistakes'
import { isUnsigned, partWords } from '../story/parts'
import { SEE_THE_PLANS } from '../story/plans'
import { sendingWords } from '../story/sending'
import { PICK_IT_UP } from '../story/small-things'
import * as told from '../story/told'
import { atTheTubs, pickedUpFrom, tubsLabel, washedUpLabel } from './beach'
import { lookOf, neatly } from './bench'
import { bigDayThingLabel, pressBigDayThing } from './big-days'
import { ferryLabel, takeTheFerry } from './ferry'
import { isBeside, lookInto } from './finding'
import { backAt, doesNow } from './games'
import { jobState } from './job-state'
import { atTheKerb, atTheWorkbench, kerbLabel, putRight, workbenchLabel } from './kerb'
import { atTheMat, matLabel } from './letters'
import { atTheLight, lightLabel } from './light'
import { parcelOpened } from './ordering'
import { heard, tell } from './outcome'
import { atTheBoard, atThePlan, planLabel } from './plans'
import { presentOn } from './presents'
import { pressQuestThing, questFitted, questThingLabel } from './quests'
import { isLastTramWaiting } from './scenes'
import { atTheFarMap } from './sending'
import { sleepsInUntil } from './sleeping-in'
import { pressSmallThing, smallThingLabel } from './small-things'
import { talkLabel, talkTo } from './talk'
import { firstTime } from './waking'

/** What A will do to whatever is in front of you, and what happens when it is pressed. */

const travelling = (save: Save) => save.printers.find(({ kind }) => kind === 'travelling')
const isHere = (bench?: BenchId) => (print: { bench?: BenchId }) => print.bench === bench
/** Finished, for somebody who asked, and waiting here. */
const partsReady = (save: Save, bench?: BenchId) => save.shelf.filter(print => !print.for && isHere(bench)(print))
/** Of those, the ones you could take now. The lens gear is a piece or two to a trip, however many hands you have. */
const partsToTake = (save: Save, bench?: BenchId) => partsReady(save, bench).filter(({ part }) => pickUp(save, part, bench) !== save)
const boxesReady = (save: Save) => save.shelf.filter(print => print.for && !print.bench)
/** After that you know the way, and Pat has said it. */
const isFirstPostToday = (save: Save) => !save.today.some(({ what }) => what === 'posted')

/** The one on the pier, unless it says where. */
const isPitchOpen = (save: Save, village?: VillageId | 'street') => openPitch(save)?.area === (village ?? 'pier')

function printerLabel(save: Save, printer: Printer): string {
  if (partsToTake(save).length > 0)
    return 'Pick it up'
  return printer.job ? 'Check the print' : 'Use the printer'
}

function shelfLabel(village: Village, save: Save): string {
  if (partsToTake(save).length > 0)
    return 'Pick it up'
  if (boxesReady(save).length === 0)
    return 'Look at the shelf'
  return packsItself(village, save) ? 'Pick up the parcels' : 'Tape up the boxes'
}

/** Whoever keeps a counter is in, so there is somebody to talk to at it. */
const isServing = (seller: Seller, people: readonly Neighbour[]) => people.some(({ who }) => who === seller)

/** The words for what A will do. `people` are whoever is in the room. */
export function labelFor(village: Village, save: Save, target: Target, people: readonly Neighbour[] = []): string {
  if ('who' in target)
    return talkLabel(village, save, target.who)
  if ('door' in target)
    return doorLabel(save, target.door)
  const { use } = target.thing
  const small = smallThingLabel(save, target.thing)
  if (small)
    return small
  const quest = questThingLabel(village, save, target.thing)
  if (quest)
    return quest
  switch (use.kind) {
    case 'look': return use.label
    case 'part': return partLabel(village, save, use.part)
    case 'printer': return printerLabel(save, printerAt(save, use.slot)!)
    case 'shelf': return shelfLabel(village, save)
    case 'bench': return benchLabel(save, use.bench)
    case 'counter': return counterLabel(save, use.seller, isServing(use.seller, people))
    case 'for-sale': return `Look at ${village.places.find(({ id }) => id === use.place)!.name.toLowerCase()}`
    case 'bed': return bedLabel(village, save)
    case 'pegboard': return 'Look at the pegboard'
    case 'home-shelf': return 'Look at your shelf'
    case 'pats-window': return 'Look at Pat’s window'
    case 'board': return 'Read the noticeboard'
    case 'tram-stop': return save.fitted['tram-lever'] ? 'Catch the tram' : 'Look at the tram stop'
    case 'railcar': return railcarRuns(save) ? 'Catch the railcar' : 'Look under the sheet'
    case 'ferry': return ferryLabel(save, use.to)
    case 'stall': return isPitchOpen(save, use.village) ? 'Open the stall' : 'Look at the stall'
    case 'delivery': return 'Open the parcel'
    case 'quest': return 'Have a look'
    case 'washed-up': return washedUpLabel(save, use)
    case 'sorting': return tubsLabel(save)
    case 'big-day': return bigDayThingLabel(save, use.day, use.thing)
    case 'kerb': return kerbLabel(save, use.from)
    case 'workbench': return workbenchLabel(save)
    case 'mat': return matLabel(save)
    case 'light': return lightLabel(save)
    case 'tin': return 'Open the puzzle tin'
    case 'postcards': return 'Look at the postcards'
    case 'plans': return SEE_THE_PLANS
    case 'plan': return planLabel(save, use.plan)
    case 'far-map': return sendingWords.label
    case 'small': return PICK_IT_UP
  }
}

function counterLabel(save: Save, seller: Seller, isIn: boolean): string {
  if (seller === 'Pat' && save.carrying.some(print => print.for))
    return 'Post the parcels'
  const [away] = seller === 'Pat' ? toPostAway(save) : []
  if (away)
    return `Post ${partWords[away.part]!.carry}`
  return isIn ? `Talk to ${seller}, or buy` : 'See what’s for sale'
}

function bedLabel(village: Village, save: Save): string {
  if (save.minute >= BEDTIME)
    return 'Go to bed'
  return sleepsInUntil(village, save) ? 'Sleep in' : 'Sit on the bed'
}

function doorLabel(save: Save, door: Door): string {
  const shut = door.shut?.(save)
  const name = inASentence(doorName(save, door))
  return shut && 'buys' in shut ? `Look at ${name}` : `Try ${name}`
}

function partLabel(village: Village, save: Save, id: string): string {
  const { thing, carry } = partWords[id]!
  if (canPutRight(village, save, id))
    return `Put ${thing} right`
  const now = doesNow(village, save, id)
  if (!save.asked.includes(id))
    return now ?? `Look at ${thing}`
  const state = jobState(save, id)
  if (state === 'held' && !wantsAnother(village, save, id))
    return `Fit ${carry}`
  if (now)
    return now
  return state === 'asked' && find(village, id).sizes.length > 0 ? `Measure ${thing}` : `Look at ${thing}`
}

function benchLabel(save: Save, bench: BenchId): string {
  if (partsToTake(save, bench).length > 0)
    return 'Pick it up'
  return travelling(save) ? 'Use the workbench' : 'Look at the workbench'
}

/** A was pressed. `roll` is the dice for how soon a wrong plastic cracks. `people` are whoever is in the room. */
export function press(village: Village, save: Save, target: Target, roll: number, people: readonly Neighbour[] = []): Outcome {
  if ('who' in target)
    return talkTo(village, save, target.who)
  if ('door' in target)
    return atTheDoor(save, target.door)
  return pressThing(village, save, target.thing, roll, people)
}

function atTheDoor(save: Save, door: Door): Outcome {
  const shut = door.shut?.(save)
  if (!shut)
    return { save, says: [] }
  if ('says' in shut)
    return { save, says: tell(...shut.says) }
  return { save, says: [], then: 'offers' in shut ? { kind: 'ticket' } : { kind: 'place', place: shut.buys } }
}

function pressThing(village: Village, save: Save, thing: Thing, roll: number, people: readonly Neighbour[]): Outcome {
  const { use } = thing
  const small = pressSmallThing(save, thing)
  if (small)
    return small
  const quest = pressQuestThing(village, save, thing, people)
  if (quest)
    return quest
  switch (use.kind) {
    case 'look': return { save, says: tell(...saysToday(village, save, use), ...presentOn(village, save, thing)) }
    case 'part': return atThePart(village, save, thing, find(village, use.part), roll, people)
    case 'printer': return atThePrinter(save, printerAt(save, use.slot)!)
    case 'shelf': return atTheShelf(village, save)
    case 'bench': return atTheBench(save, use.bench)
    case 'counter': return atTheCounter(village, save, use.seller, people)
    case 'for-sale': return { save, says: [], then: { kind: 'place', place: use.place } }
    case 'bed': return atTheBed(village, save)
    case 'pegboard':
    case 'home-shelf':
    case 'postcards':
    case 'board':
    case 'pats-window': return { save, says: [], then: { kind: use.kind } }
    case 'tin': return { save, says: [], then: { kind: 'daily' } }
    case 'tram-stop': return atTheStop(save)
    case 'railcar': return atTheRailcar(save)
    case 'ferry': return takeTheFerry(village, save, use.to, people)
    case 'stall': return use.village === 'street' ? onTheStep(save) : use.village ? atTheTable(save, use.village) : atTheStall(save)
    case 'delivery': return parcelOpened(village, save)
    case 'quest':
    case 'small': return { save, says: [] }
    case 'kerb': return atTheKerb(save, use.from)
    case 'workbench': return atTheWorkbench(save)
    case 'mat': return atTheMat(save)
    case 'light': return atTheLight(save)
    case 'plans': return atTheBoard(save)
    case 'plan': return atThePlan(save, use.plan)
    case 'far-map': return atTheFarMap(save)
    case 'washed-up': return pickedUpFrom(save, use)
    case 'sorting': return atTheTubs(save, people)
    case 'big-day': return pressBigDayThing(village, save, use.day, use.thing)
  }
}

/** Onto the bed, where the time goes by quicker. */
export const sitDown = (save: Save): Outcome => ({ save, says: told.bedSit, then: 'sit' })

function atTheBed(village: Village, save: Save): Outcome {
  if (isLastTramWaiting(village, save))
    return { save, says: told.tramFirst }
  // By day it is the same page, when there is a lie-in to offer. Sitting down is on it too.
  return save.minute >= BEDTIME || sleepsInUntil(village, save) ? { save, says: [], then: { kind: 'bedtime' } } : sitDown(save)
}

function atTheStall(save: Save): Outcome {
  if (!isPitchOpen(save)) {
    const today = pitchToday(save)
    return { save, says: today?.area === 'pier' && save.minute < today.opens ? told.stallLater(clockWords(today.opens)) : told.stallShut }
  }
  if (Object.keys(save.stock).length === 0)
    return { save, says: told.stallEmpty }
  return { ...firstTime(save, 'haggle'), then: { kind: 'stall' } }
}

/** The same again, outside the post office, until there is one on the pier. */
function onTheStep(save: Save): Outcome {
  if (!isPitchOpen(save, 'street')) {
    const { opens, closes } = pitchToday(save)!
    return { save, says: told.stepShut(`${clockWords(opens)} to ${clockWords(closes)}`) }
  }
  return Object.keys(save.stock).length === 0 ? { save, says: told.stepEmpty } : { ...firstTime(save, 'haggle'), then: { kind: 'stall' } }
}

/** The same as the one on the pier, on a day of its own, with somebody else minding it. */
function atTheTable(save: Save, id: VillageId): Outcome {
  const { gives, people: [minder] } = villageCalled(id)
  const { day, opens, closes } = gives.stall!
  if (!isPitchOpen(save, id))
    return { save, says: told.laneShut(day, `${clockWords(opens)} to ${clockWords(closes)}`) }
  if (Object.keys(save.stock).length === 0)
    return { save, says: told.laneEmpty(minder!) }
  return { ...firstTime(save, 'haggle'), then: { kind: 'stall' } }
}

function atTheRailcar(save: Save): Outcome {
  return railcarRuns(save) ? { ...firstTime(save, 'railcar'), then: { kind: 'railcar' } } : { save, says: told.railcarSheeted }
}

function atThePart(village: Village, save: Save, thing: Thing, part: Part, roll: number, people: readonly Neighbour[]): Outcome {
  const { id } = part
  const words = partWords[id]!
  if (canPutRight(village, save, id))
    return putRight(village, save, id)
  const back = backAt(village, save, id)
  if (!save.asked.includes(id))
    return back ?? (isDone(village, save, id) ? { save, says: tell(lookOf(village, save, id) ?? words.mended) } : lookInto(village, save, part, people.filter(isBeside(thing))))
  const state = jobState(save, id)
  if (state === 'held' && !wantsAnother(village, save, id))
    return fitIt(village, save, part, roll, people)
  if (back)
    return back
  // The lighthouse door is the same as your garden gate: there is nothing to measure.
  if (state === 'asked' && part.sizes.length === 0)
    return { save: measure(save, id), says: tell(words.measured) }
  if (state === 'asked')
    return { save, says: [], then: { kind: 'measure', part: id } }
  return { save, says: tell(words.measured) }
}

function fitIt(village: Village, save: Save, { id, who, gears, pieces = 1 }: Part, roll: number, people: readonly Neighbour[]): Outcome {
  const { carry, fitted } = partWords[id]!
  const after = fit(village, save, id, roll)
  const print = save.carrying.find(isForJob(id))!
  const praise = heard(neatly(village, after, id, print), people)
  const theirs = heard(whatTheySay(id, print, gears), people)
  const look = lookOf(village, after, id)
  // Whoever asked says what came of it when you can hear them. What there is to see is for when you look, and for an empty room.
  const wrong = theirs.length > 0 || !look ? theirs : tell(look)
  if (isDone(village, save, id))
    return { save: after, says: [...told.mendedAgain(carry), ...wrong, ...praise], fitted: id }
  if (!isDone(village, after, id))
    return { save: after, says: [...after.carrying.some(isForJob(id)) ? told.pieceInAndOneMore : told.pieceIn(pieces - after.fitted[id]!.pieces), ...theirs], fitted: id }
  const left = village.parts.length - countFitted(village, after)
  const isOneOfTheSixty = village.parts.some(part => part.id === id)
  // The hooks are only counted out loud at the start and the end. The pegboard itself says the rest. And nothing comes
  // between Ida’s words about the last piece of the lens gear and what Len says next.
  const isTheLight = pieces > 1
  const board = isOneOfTheSixty && !isTheLight && (left === 0 || left === village.parts.length - 1) ? told.onThePegboard(left) : []
  const pays = after.cash - save.cash
  const money = isUnsigned(save, id) ? told.leftForYou(pays) : told.paid(who, pays)
  const howItCameOut = isTheLight ? [] : [...wrong, ...(pays > 0 ? money : []), ...praise]
  const hint = firstHint(after, id, praise.length > 0 && !isTheLight)
  // Whoever asked for something nobody needs goes on to the next of it, however this one came out.
  const { save: now, says, then } = questFitted(village, hint.save, id, people)
  return { save: now, says: [...heard(fitted, people), ...howItCameOut, ...board, ...hint.says, ...says], fitted: id, ...(then ? { then } : {}) }
}

/** For the ones that snap, have a bit sticking out or go backwards, which happens while whoever asked is looking at it. */
function whatTheySay(id: string, { mistake }: Print, board?: string): Outcome['says'] {
  const line = mistake && (wentWrong[id]?.[mistake] ?? (mistake === 'backwards' ? goesBackwards[board ?? ''] : undefined))
  return line ? [line] : []
}

/** The first thing you mend lets you out, and the first neat one turns its hook brass. */
function firstHint(save: Save, id: string, isNeat: boolean): Outcome {
  if (id === 'gate-handle')
    return firstTime(save, 'wander')
  return isNeat ? firstTime(save, 'neat') : { save, says: [] }
}

/**
 * What is right in front of you first: what is lying on this printer, or on the shelf when that is what you pressed. Then
 * whatever is on another printer, and what has been put by on the shelf last of all, so with your hands full it stays there.
 */
function nearestFirst(ready: Print[], printer?: string): Print[] {
  const howFar = (print: Print) => print.printer === printer ? 0 : print.printer ? 1 : 2
  return ready.toSorted((a, b) => howFar(a) - howFar(b))
}

/** `printer` is the one you are at. At the shelf, or a workbench, you are at none. */
function pickUpAll(save: Save, { bench, printer }: { bench?: BenchId, printer?: string } = {}): Outcome {
  let after = save
  for (const { part } of nearestFirst(partsReady(save, bench), printer))
    after = pickUp(after, part, bench)
  const taken = after.carrying.slice(save.carrying.length).map(({ part }) => part)
  // Two of the same can only be pieces of the lens gear.
  const names = [...new Set(taken)].map(part => taken.filter(other => other === part).length > 1 ? told.twoPieces : partWords[part]!.carry)
  const isLeft = (print: Print) => after.shelf.includes(print)
  const hadProps = save.shelf.some(print => print.hasProps && !isLeft(print))
  const { save: now, says } = backForMore(after, partsToTake({ ...after, canCarry: after.canCarry + 1 }, bench).length > 0)
  return { save: now, says: [...told.pickedUp(names), ...hadProps ? propsOff : [], ...says] }
}

const LEFT_ONE = 'left-one-behind'

/** With one pair of hands, what you leave behind is another walk. The first time you come back for it, you hear of a backpack, unless Bex has told you. */
function backForMore(save: Save, isLeavingOne: boolean): Outcome {
  if (save.canCarry > 1 || save.seen.includes('first-backpack') || save.seen.includes('bex-backpack'))
    return { save, says: [] }
  if (save.seen.includes(LEFT_ONE))
    return firstTime(save, 'backpack')
  return { save: isLeavingOne ? { ...save, seen: [...save.seen, LEFT_ONE] } : save, says: [] }
}

function atThePrinter(save: Save, printer: Printer): Outcome {
  if (partsToTake(save).length > 0)
    return pickUpAll(save, { printer: printer.id })
  // The page shows how far it has got, when it is busy.
  return { save, says: [], then: { kind: 'printer', printer: printer.id } }
}

function atTheShelf(village: Village, save: Save): Outcome {
  if (partsToTake(save).length > 0)
    return pickUpAll(save)
  if (boxesReady(save).length === 0)
    return { save, says: partsReady(save).length > 0 ? told.handsFull : told.shelfEmpty }
  const after = boxUp(village, save)
  if (after === save)
    return { save, says: told.handsFull }
  const count = after.carrying.length - save.carrying.length
  return { save: after, says: packsItself(village, save) ? told.packedForYou(count) : told.boxedUp(count, isFirstPostToday(save)) }
}

function atTheBench(save: Save, bench: BenchId): Outcome {
  if (partsToTake(save, bench).length > 0)
    return pickUpAll(save, { bench })
  const printer = travelling(save)
  if (!printer)
    return { save, says: told.benchEmpty }
  if (printer.job && printer.job.bench !== bench)
    return { save, says: told.benchElsewhere }
  return { save, says: [], then: { kind: 'printer', printer: printer.id, bench } }
}

function atTheCounter(village: Village, save: Save, seller: Seller, people: readonly Neighbour[]): Outcome {
  const away = seller === 'Pat' ? toPostAway(save) : []
  if (seller !== 'Pat' || (away.length === 0 && !save.carrying.some(print => print.for)))
    return { save, says: [], then: { kind: isServing(seller, people) ? 'served' : 'counter', seller } }
  const sent = postAway(village, save)
  const after = postParcels(sent)
  const count = sent.carrying.length - after.carrying.length
  const isPatHere = isServing('Pat', people)
  const taken = isPatHere ? told.patTakes(count, save.day) : told.leftOnTheScale(count)
  const answered = away.map(({ part }) => letterFor(save, part)!)
  const goingFar = answered.length > 0 ? told.postedAway(answered.map(placeCalled), isPatHere, answered[0]!.number) : []
  const money = after.cash - save.cash
  // Doing one again for somebody pays nothing, and that goes without saying.
  return { save: after, says: [...count > 0 && isFirstPostToday(save) ? taken : [], ...goingFar, ...money > 0 ? told.posted(money) : []] }
}

function atTheStop(save: Save): Outcome {
  if (!save.fitted['tram-lever'])
    return { save, says: told.tramStopped }
  return { save, says: [], then: { kind: save.hasTicket ? 'tram' : 'ticket' } }
}
