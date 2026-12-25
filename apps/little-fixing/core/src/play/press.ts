import type { Neighbour, Target } from '../places/looking'
import type { Door, Thing } from '../places/types'
import type { BenchId, Part, Printer, Save, Seller, Village, VillageId } from '../rules/types'
import type { Outcome } from './outcome'
import { clockWords } from '../clock'
import { doorName } from '../places/looking'
import { inASentence } from '../places/names'
import { BEDTIME } from '../rules/calendar'
import { ownPrinters, packsItself } from '../rules/helpers'
import { countFitted, find, findItem, isDone } from '../rules/items'
import { fit, measure, pickUp, wantsAnother } from '../rules/jobs'
import { boxUp, postParcels } from '../rules/orders'
import { openPitch } from '../rules/stall'
import { railcarRuns, villageCalled } from '../rules/villages'
import { isUnsigned, partWords } from '../story/parts'
import * as told from '../story/told'
import { daysAfter } from '../story/when'
import { isBeside, lookInto } from './finding'
import { jobState } from './guide'
import { tell } from './outcome'
import { isLastTramWaiting } from './scenes'
import { talkLabel, talkTo } from './talk'
import { firstTime } from './waking'

/** What A will do to whatever is in front of you, and what happens when it is pressed. */

const travelling = (save: Save) => save.printers.find(({ kind }) => kind === 'travelling')
const isHere = (bench?: BenchId) => (print: { bench?: BenchId }) => print.bench === bench
/** Finished, for somebody who asked, and waiting here. */
const partsReady = (save: Save, bench?: BenchId) => save.shelf.filter(print => !print.for && isHere(bench)(print))
/** Of those, the ones you could take now. The lens gear is one piece to a trip, however many hands you have. */
const partsToTake = (save: Save, bench?: BenchId) => partsReady(save, bench).filter(({ part }) => pickUp(save, part, bench) !== save)
const ordersReady = (save: Save) => save.shelf.filter(print => print.for && !print.bench)
/** After that you know the way, and Pat has said it. */
const isFirstPostToday = (save: Save) => !save.today.some(({ what }) => what === 'posted')

/** The one on the pier, unless it says which village. */
const isPitchOpen = (save: Save, village?: VillageId) => openPitch(save)?.area === (village ?? 'pier')

function printerLabel(save: Save, printer: Printer): string {
  if (partsToTake(save).length > 0)
    return 'Pick it up'
  return printer.job ? 'Check the print' : 'Use the printer'
}

function shelfLabel(village: Village, save: Save): string {
  if (partsToTake(save).length > 0)
    return 'Pick it up'
  if (ordersReady(save).length === 0)
    return 'Look at the shelf'
  return packsItself(village, save) ? 'Pick up the parcels' : 'Box up the orders'
}

export function labelFor(village: Village, save: Save, target: Target): string {
  if ('who' in target)
    return talkLabel(village, save, target.who)
  if ('door' in target)
    return doorLabel(save, target.door)
  const { use } = target.thing
  switch (use.kind) {
    case 'look': return use.label
    case 'part': return partLabel(village, save, use.part)
    case 'printer': return printerLabel(save, ownPrinters(save)[use.slot]!)
    case 'shelf': return shelfLabel(village, save)
    case 'bench': return benchLabel(save, use.bench)
    case 'counter': return use.seller === 'Pat' && save.carrying.some(print => print.for) ? 'Post the parcels' : 'See what’s for sale'
    case 'for-sale': return `Look at ${village.places.find(({ id }) => id === use.place)!.name.toLowerCase()}`
    case 'bed': return save.minute >= BEDTIME ? 'Go to bed' : 'Sit on the bed'
    case 'pegboard': return 'Look at the pegboard'
    case 'tram-stop': return save.fitted['tram-lever'] ? 'Catch the tram' : 'Look at the tram stop'
    case 'railcar': return railcarRuns(save) ? 'Catch the railcar' : 'Look under the sheet'
    case 'stall': return isPitchOpen(save, use.village) ? 'Open the stall' : 'Look at the stall'
  }
}

function doorLabel(save: Save, door: Door): string {
  const shut = door.shut?.(save)
  const name = inASentence(doorName(save, door))
  return shut && 'buys' in shut ? `Look at ${name}` : `Try ${name}`
}

function partLabel(village: Village, save: Save, id: string): string {
  const { thing, carry } = partWords[id]!
  if (!save.asked.includes(id))
    return `Look at ${thing}`
  const state = jobState(save, id)
  if (state === 'held' && !wantsAnother(village, save, id))
    return `Fit ${carry}`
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
  switch (use.kind) {
    case 'look': {
      const later = use.later?.findLast(({ after, nextDay }) => daysAfter(after, nextDay ? 1 : 0)(village, save))
      return { save, says: tell(...(later ?? use).says) }
    }
    case 'part': return atThePart(village, save, thing, find(village, use.part), roll, people)
    case 'printer': return atThePrinter(village, save, ownPrinters(save)[use.slot]!)
    case 'shelf': return atTheShelf(village, save)
    case 'bench': return atTheBench(village, save, use.bench)
    case 'counter': return atTheCounter(save, use.seller, people)
    case 'for-sale': return { save, says: [], then: { kind: 'place', place: use.place } }
    case 'bed': return atTheBed(village, save)
    case 'pegboard': return { save, says: [], then: { kind: 'pegboard' } }
    case 'tram-stop': return atTheStop(save)
    case 'railcar': return atTheRailcar(save)
    case 'stall': return use.village ? atTheTable(save, use.village) : atTheStall(save)
  }
}

function atTheBed(village: Village, save: Save): Outcome {
  if (isLastTramWaiting(village, save))
    return { save, says: told.tramFirst }
  return save.minute >= BEDTIME ? { save, says: [], then: { kind: 'bedtime' } } : { save, says: told.bedSit, then: 'sit' }
}

function atTheStall(save: Save): Outcome {
  if (!isPitchOpen(save))
    return { save, says: told.stallShut }
  if (Object.keys(save.stock).length === 0)
    return { save, says: told.stallEmpty }
  return { ...firstTime(save, 'haggle'), then: { kind: 'stall' } }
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
  if (!save.asked.includes(id))
    return isDone(village, save, id) ? { save, says: tell(words.mended) } : lookInto(village, save, part, people.filter(isBeside(thing)))
  const state = jobState(save, id)
  if (state === 'held' && !wantsAnother(village, save, id))
    return fitIt(village, save, part, roll, people)
  // The lighthouse door is the same as your garden gate: there is nothing to measure.
  if (state === 'asked' && part.sizes.length === 0)
    return { save: measure(save, id), says: tell(words.measured) }
  if (state === 'asked')
    return { save, says: [], then: { kind: 'measure', part: id } }
  return { save, says: tell(words.measured) }
}

function fitIt(village: Village, save: Save, { id, who, pays, pieces = 1 }: Part, roll: number, people: readonly Neighbour[]): Outcome {
  const { carry, fitted } = partWords[id]!
  const after = fit(village, save, id, roll)
  if (isDone(village, save, id))
    return { save: after, says: told.mendedAgain(carry), fitted: id }
  if (!isDone(village, after, id))
    return { save: after, says: told.pieceIn(pieces - after.fitted[id]!.pieces), fitted: id }
  const left = village.parts.length - countFitted(village, after)
  const isOnAHook = village.parts.some(part => part.id === id)
  // The hooks are only counted out loud at the start and the end. The pegboard itself says the rest. And nothing comes
  // between Ida’s words about the last piece of the lens gear and what Len says next.
  const isTheLight = pieces > 1
  const board = isOnAHook && !isTheLight && (left === 0 || left === village.parts.length - 1) ? told.onThePegboard(left) : []
  const money = isUnsigned(save, id) ? told.leftForYou(pays) : told.paid(who, pays)
  const free = id === 'gate-handle' ? firstTime(after, 'wander') : { save: after, says: [] }
  return { save: free.save, says: [...heard(fitted, people), ...(pays > 0 ? money : []), ...board, ...free.says], fitted: id }
}

/** Somebody who is not in the room cannot be heard, so a line of theirs goes to nobody rather than to an empty room. */
function heard(says: Outcome['says'], people: readonly Neighbour[]): Outcome['says'] {
  return people.length === 0 ? says : says.filter(({ who }) => !who || people.some(person => person.who === who))
}

function pickUpAll(save: Save, bench?: BenchId): Outcome {
  let after = save
  for (const { part } of partsReady(save, bench))
    after = pickUp(after, part, bench)
  const names = after.carrying.slice(save.carrying.length).map(({ part }) => partWords[part]!.carry)
  return { save: after, says: told.pickedUp(names) }
}

function atThePrinter(village: Village, save: Save, printer: Printer): Outcome {
  if (partsToTake(save).length > 0)
    return pickUpAll(save)
  if (printer.job)
    return { save, says: told.printerRunning(findItem(village, printer.job.part).name, printer.job.left) }
  return { save, says: [], then: { kind: 'printer', printer: printer.id } }
}

function atTheShelf(village: Village, save: Save): Outcome {
  if (partsToTake(save).length > 0)
    return pickUpAll(save)
  if (ordersReady(save).length === 0)
    return { save, says: partsReady(save).length > 0 ? told.handsFull : told.shelfEmpty }
  const after = boxUp(village, save)
  if (after === save)
    return { save, says: told.handsFull }
  const count = after.carrying.length - save.carrying.length
  return { save: after, says: packsItself(village, save) ? told.packedForYou(count) : told.boxedUp(count, isFirstPostToday(save)) }
}

function atTheBench(village: Village, save: Save, bench: BenchId): Outcome {
  if (partsToTake(save, bench).length > 0)
    return pickUpAll(save, bench)
  const printer = travelling(save)
  if (!printer)
    return { save, says: told.benchEmpty }
  if (printer.job)
    return { save, says: printer.job.bench === bench ? told.printerRunning(findItem(village, printer.job.part).name, printer.job.left) : told.benchElsewhere }
  return { save, says: [], then: { kind: 'printer', printer: printer.id, bench } }
}

function atTheCounter(save: Save, seller: Seller, people: readonly Neighbour[]): Outcome {
  if (seller !== 'Pat' || !save.carrying.some(print => print.for))
    return { save, says: [], then: { kind: 'counter', seller } }
  const after = postParcels(save)
  const count = save.carrying.length - after.carrying.length
  const isPatHere = people.some(({ who }) => who === 'Pat')
  const taken = isPatHere ? told.patTakes(count, save.day) : told.leftOnTheScale(count)
  return { save: after, says: [...isFirstPostToday(save) ? taken : [], ...told.posted(after.cash - save.cash)] }
}

function atTheStop(save: Save): Outcome {
  if (!save.fitted['tram-lever'])
    return { save, says: told.tramStopped }
  return { save, says: [], then: { kind: save.hasTicket ? 'tram' : 'ticket' } }
}
