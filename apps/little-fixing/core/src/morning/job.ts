import type { ThingId } from '../places/types'
import type { PlasticId, Save, Village } from '../rules/types'
import type { Line } from './lines'
import { gateIsOpen } from '../places/looking'
import { ask, asksToday, BEDTIME, find, fit, isDone, measure, pickUp, printMinutes, sleep, startPrint, WHY_NOT_WORDS, whyNot } from '../rules/rules'
import { lines, printerRunning, printStarted } from './lines'

/**
 * The gate handle, start to finish: what each thing says A will do, and what happens when it is pressed. Step 1 of the
 * build order has this one job, so its words live here; the rules underneath work for all 60.
 */

export const JOB = 'gate-handle'
export const PRINTER = 'printer-1'

/** What a press of A gives back. */
export interface Outcome {
  save: Save
  says: Line[]
  /** What the screen does next: choose a plastic, sit on the bed, or wake up tomorrow (`save` is already the morning). */
  then?: 'choose' | 'sit' | 'wake'
  /** A part has just gone in: the squash, the dust and the click. */
  fitted?: string
}

/** The game's first moment: Bex asks. */
export function firstMorning(village: Village, save: Save): Outcome {
  const [first] = asksToday(village, save)
  return first ? { save: ask(village, save, first.id), says: lines.morning } : { save, says: [] }
}

const isAsked = (save: Save) => save.asked.includes(JOB)
const isMeasured = (save: Save) => save.measured.includes(JOB)
const isHeld = (save: Save) => save.carrying.some(print => print.part === JOB)
const isReady = (save: Save) => save.shelf.length > 0
const running = (save: Save) => save.printers.find(printer => printer.id === PRINTER)?.job ?? null

/** Measured, and no copy of it is being printed, waiting or in your hands. */
export function needsPrinting(save: Save): boolean {
  return isAsked(save) && isMeasured(save) && !running(save) && !isReady(save) && !isHeld(save)
}

/** The line at the bottom when there is nothing in front of you: what to do next. */
export function goal(village: Village, save: Save): string {
  if (isHeld(save) && isAsked(save))
    return 'Fit the handle to the gate'
  if (isReady(save))
    return 'Pick it up from the printer'
  if (running(save))
    return 'Printing. Have a wander, or sit on the bed'
  if (isAsked(save))
    return isMeasured(save) ? 'Print a gate handle' : 'Look at the garden gate'
  return isDone(village, save, JOB) ? 'The way out is open. Have a look' : 'Talk to Bex'
}

/** What A will do to the thing in front of you. */
export function labelFor(save: Save, thing: ThingId): string {
  switch (thing) {
    case 'gate': return isHeld(save) && isAsked(save) ? 'Fit the handle' : 'Look at the gate'
    case 'printer': return isReady(save) ? 'Pick it up' : running(save) ? 'Check the print' : needsPrinting(save) ? 'Use the printer' : 'Look at the printer'
    case 'bed': return save.minute >= BEDTIME ? 'Go to sleep' : 'Sit on the bed'
    case 'bex': return 'Talk to Bex'
    case 'cat': return 'Say hello'
    case 'sign': return 'Read the sign'
    case 'pegboard': return 'Look at the pegboard'
    case 'lamp': return 'Look at the lamp'
    case 'plant': return 'Look at the plant'
    case 'parcel': return 'Look at the parcel'
    case 'kettle': return 'Look at the kettle'
    case 'table': return 'Look at the table'
    case 'wellies': return 'Look at the wellies'
    case 'butt': return 'Look in the water butt'
    case 'beans': return 'Look at the beans'
    case 'street-lamp': return 'Look at the lamp'
  }
}

/** A was pressed. `roll` is the dice for how soon a wrong plastic cracks. */
export function press(village: Village, save: Save, thing: ThingId, roll: number): Outcome {
  switch (thing) {
    case 'gate': return atTheGate(village, save, roll)
    case 'printer': return atThePrinter(village, save)
    case 'bed': return save.minute >= BEDTIME ? asleep(village, save) : { save, says: lines.bedSit, then: 'sit' }
    case 'bex': return { save, says: bexSays(village, save) }
    case 'pegboard': return { save, says: isDone(village, save, JOB) ? lines.pegboardStarted : lines.pegboard }
    case 'parcel': return { save, says: gateIsOpen(save) ? lines.parcelOpen : lines.parcelShut }
    case 'street-lamp': return { save, says: lines.streetLamp }
    default: return { save, says: lines[thing] }
  }
}

function asleep(village: Village, save: Save): Outcome {
  const morning = sleep(village, save)
  return { save: morning, says: [...lines.morningAgain, ...morningNews(village, save, morning)], then: 'wake' }
}

/** What Bex has to tell you when you wake: only that the handle cracked in the night, for now. */
export function morningNews(village: Village, evening: Save, morning: Save): Line[] {
  return isDone(village, morning, JOB) && isAsked(morning) && !isAsked(evening) ? lines.handleCracked : []
}

function atTheGate(village: Village, save: Save, roll: number): Outcome {
  if (isHeld(save) && isAsked(save))
    return { save: fit(village, save, JOB, roll), says: lines.gateFitted, fitted: JOB }
  if (!isAsked(save))
    return { save, says: lines.gateMended }
  if (isMeasured(save))
    return { save, says: isDone(village, save, JOB) ? lines.gateCracked : lines.gateMeasured }
  return { save: measure(save, JOB), says: lines.gateFirstLook }
}

function atThePrinter(village: Village, save: Save): Outcome {
  if (isReady(save)) {
    const after = pickUp(save, save.shelf[0]!.part)
    return { save: after, says: after === save ? lines.printerHandsFull : lines.pickedUp }
  }
  const job = running(save)
  if (job)
    return { save, says: printerRunning(find(village, job.part).name, job.left) }
  return needsPrinting(save) ? { save, says: [], then: 'choose' } : { save, says: lines.printerFirst }
}

function bexSays(village: Village, save: Save): Line[] {
  if (isHeld(save) && isAsked(save))
    return lines.bexWatching
  if (isReady(save))
    return lines.bexReady
  if (running(save))
    return lines.bexPrinting
  if (!isAsked(save))
    return isDone(village, save, JOB) ? lines.bexFree : lines.morning
  if (isDone(village, save, JOB))
    return lines.bexCracked
  return isMeasured(save) ? lines.bexMeasured : lines.bexBeforeLooking
}

/** A plastic was chosen: the print starts, or you are told why it cannot. */
export function printIn(village: Village, save: Save, plastic: PlasticId): Outcome {
  const reason = whyNot(village, save, PRINTER, JOB, plastic)
  if (reason)
    return { save, says: [{ who: null, words: WHY_NOT_WORDS[reason] }] }
  const printer = save.printers.find(candidate => candidate.id === PRINTER)!
  return {
    save: startPrint(village, save, PRINTER, JOB, plastic),
    says: printStarted(find(village, JOB).name, plastic, printMinutes(village, printer, JOB)),
  }
}

/** B: what is in your notebook. The clock stops while you read it. */
export function notebook(village: Village, save: Save): Line[] {
  const words = save.asked.map((id) => {
    const part = find(village, id)
    const size = save.measured.includes(id) ? part.sizes.map(({ name, mm }) => `${name} ${mm} mm`).join(', ') : 'not measured yet'
    return `${part.name}, for ${part.who}. ${part.clue}. ${size[0]!.toUpperCase()}${size.slice(1)}.`
  })
  return (words.length > 0 ? words : ['Your notebook. Nobody needs anything today.']).map(entry => ({ who: null, words: entry }))
}
