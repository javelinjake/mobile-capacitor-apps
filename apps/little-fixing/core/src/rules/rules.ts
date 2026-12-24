import type { AreaId, Part, PlaceId, PlasticId, Print, Printer, Save, Village, WhyNot } from './types'

/**
 * The jobs, the printing and the clock. Every action is a save going in and a new save coming out: nothing is changed
 * in place, and an action that cannot happen gives back the very same save. Time only passes through `passTime` and
 * `sleep`, in village minutes, and a dice roll is always passed in.
 */

export const DAY_STARTS = 7 * 60
export const BEDTIME = 20 * 60
export const QUIET_FROM = 22 * 60
export const NOD_OFF = 25 * 60
export const DAYS_BETWEEN_ASKS = 3
export const PRINTS_A_SPOOL = 9
export const BIG_USES = 3
/** The travelling printer takes half as long again, and only prints that are an hour or less. */
export const TRAVELLING_SLOWER = 1.5
export const TRAVELLING_LIMIT = 60
const FULL_DAY = 24 * 60

/** The first morning: £22, one small printer, and four prints' worth of everything but Nylon. */
export function newSave(): Save {
  return {
    version: 1,
    day: 1,
    minute: DAY_STARTS,
    cash: 22,
    open: ['home'],
    place: 'box-room',
    asked: [],
    measured: [],
    fitted: {},
    lastFitted: {},
    cracks: [],
    printers: [{ id: 'printer-1', kind: 'small', job: null }],
    spools: { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 0 },
    shelf: [],
    carrying: [],
    canCarry: 1,
  }
}

export function find(village: Village, id: string): Part {
  const part = village.parts.find(candidate => candidate.id === id)
  if (!part)
    throw new Error(`No part called ${id}`)
  return part
}

/** Fitted, with every piece in place. A part that later cracks still counts, so a wrong plastic never shuts anything. */
export function isDone(village: Village, save: Save, id: string): boolean {
  return (save.fitted[id]?.pieces ?? 0) >= (find(village, id).pieces ?? 1)
}

function bigEnough(village: Village, save: Save, place: PlaceId | undefined): boolean {
  const size = (id: PlaceId) => village.places.findIndex(candidate => candidate.id === id)
  return place === undefined || size(save.place) >= size(place)
}

/** Who can ask for something today. */
export function asksToday(village: Village, save: Save): Part[] {
  return village.parts.filter(part =>
    !isDone(village, save, part.id)
    && !save.asked.includes(part.id)
    && save.open.includes(part.askAt ?? part.area)
    && part.needs.every(id => isDone(village, save, id))
    && bigEnough(village, save, part.place)
    && (part.plastic !== 'Nylon' || isDone(village, save, 'reel-handle'))
    && !save.asked.some(id => find(village, id).who === part.who)
    && save.day >= (save.lastFitted[part.who] ?? -99) + DAYS_BETWEEN_ASKS)
}

/** Someone tells you what is broken: the job goes in your notebook. */
export function ask(village: Village, save: Save, partId: string): Save {
  if (!asksToday(village, save).some(part => part.id === partId))
    return save
  return { ...save, asked: [...save.asked, partId] }
}

/** You have measured it. Only something somebody asked for. */
export function measure(save: Save, partId: string): Save {
  if (!save.asked.includes(partId) || save.measured.includes(partId))
    return save
  return { ...save, measured: [...save.measured, partId] }
}

/** Prints' worth of plastic one print uses. */
function uses(part: Part): number {
  return part.big ? BIG_USES : 1
}

/** Village minutes this printer takes over this part. */
export function printMinutes(village: Village, printer: Printer, partId: string): number {
  const { minutes } = find(village, partId)
  return printer.kind === 'travelling' ? Math.ceil(minutes * TRAVELLING_SLOWER) : minutes
}

/** No new prints after 10pm until the printer has soft feet. Ones already running finish. */
export function isQuiet(village: Village, save: Save): boolean {
  return save.minute >= QUIET_FROM && !isDone(village, save, 'printer-feet')
}

/** Why this print cannot start, or null when it can. */
export function whyNot(village: Village, save: Save, printerId: string, partId: string, plastic: PlasticId): WhyNot | null {
  const part = find(village, partId)
  const printer = save.printers.find(candidate => candidate.id === printerId)
  if (!printer)
    throw new Error(`No printer called ${printerId}`)
  if (printer.job)
    return 'busy'
  if (!save.measured.includes(partId))
    return 'not-measured'
  if ((part.big && printer.kind !== 'large') || (printer.kind === 'travelling' && part.minutes > TRAVELLING_LIMIT))
    return 'too-big'
  if (save.spools[plastic] < uses(part))
    return 'no-plastic'
  if (isQuiet(village, save))
    return 'quiet'
  return null
}

/** What to tell the player for each reason. */
export const WHY_NOT_WORDS: Record<WhyNot, string> = {
  'busy': 'It’s busy with something already.',
  'not-measured': 'You haven’t measured it yet.',
  'too-big': 'That’s more than this printer can manage.',
  'no-plastic': 'There isn’t enough of that plastic left.',
  'quiet': 'Not after ten. It rattles through Bex’s wall.',
}

export function startPrint(village: Village, save: Save, printerId: string, partId: string, plastic: PlasticId): Save {
  if (whyNot(village, save, printerId, partId, plastic))
    return save
  return {
    ...save,
    spools: { ...save.spools, [plastic]: save.spools[plastic] - uses(find(village, partId)) },
    printers: save.printers.map((printer) => {
      if (printer.id !== printerId)
        return printer
      const takes = printMinutes(village, printer, partId)
      return { ...printer, job: { part: partId, plastic, left: takes, takes } }
    }),
  }
}

/** Moves every print on, and puts the finished ones on the shelf. */
function runPrinters(save: Save, minutes: number): Save {
  if (save.printers.every(printer => !printer.job))
    return save
  const done: Print[] = []
  const printers = save.printers.map((printer) => {
    if (!printer.job)
      return printer
    const left = printer.job.left - minutes
    if (left > 0)
      return { ...printer, job: { ...printer.job, left } }
    done.push({ part: printer.job.part, plastic: printer.job.plastic })
    return { ...printer, job: null }
  })
  return { ...save, printers, shelf: done.length > 0 ? [...save.shelf, ...done] : save.shelf }
}

/** The clock moves on, in village minutes. At 1am you nod off and wake up at home. */
export function passTime(village: Village, save: Save, minutes: number): Save {
  if (minutes <= 0)
    return save
  const passed = Math.min(minutes, NOD_OFF - save.minute)
  const later = { ...runPrinters(save, passed), minute: save.minute + passed }
  return later.minute >= NOD_OFF ? toMorning(village, later) : later
}

/** Bed, any time from 8pm. */
export function sleep(village: Village, save: Save): Save {
  return save.minute < BEDTIME ? save : toMorning(village, save)
}

/** 7am tomorrow: prints finish overnight, and a part in the wrong plastic may have given way. */
function toMorning(village: Village, save: Save): Save {
  const rested = { ...runPrinters(save, FULL_DAY + DAY_STARTS - save.minute), day: save.day + 1, minute: DAY_STARTS }
  return crackWrongOnes(village, rested)
}

/** A cracked part goes back in the notebook. It waits while its person already wants something else. */
function crackWrongOnes(village: Village, save: Save): Save {
  let { asked } = save
  const waiting = save.cracks.filter((crack) => {
    const { who } = find(village, crack.part)
    if (crack.day > save.day || asked.some(id => find(village, id).who === who))
      return true
    asked = [...asked, crack.part]
    return false
  })
  return asked === save.asked ? save : { ...save, asked, cracks: waiting }
}

/** Takes one finished part off the shelf, if you have a hand free. */
export function pickUp(save: Save, partId: string): Save {
  const index = save.shelf.findIndex(print => print.part === partId)
  if (index < 0 || save.carrying.length >= save.canCarry)
    return save
  return {
    ...save,
    shelf: save.shelf.filter((_, position) => position !== index),
    carrying: [...save.carrying, save.shelf[index]!],
  }
}

/**
 * Fits a part you are holding where somebody asked for it. The wrong plastic fits, pays and opens the way just the same,
 * then cracks 5 to 9 days later. `roll` is the dice for how soon, from 0 up to 1. Mending it a second time pays nothing.
 */
export function fit(village: Village, save: Save, partId: string, roll: number): Save {
  const index = save.carrying.findIndex(print => print.part === partId)
  if (index < 0 || !save.asked.includes(partId))
    return save
  const part = find(village, partId)
  const { plastic } = save.carrying[index]!
  const again = isDone(village, save, partId)
  const pieces = again ? save.fitted[partId]!.pieces : (save.fitted[partId]?.pieces ?? 0) + 1
  const finished = pieces >= (part.pieces ?? 1)
  const first = finished && !again

  return {
    ...save,
    carrying: save.carrying.filter((_, position) => position !== index),
    asked: finished ? save.asked.filter(id => id !== partId) : save.asked,
    fitted: { ...save.fitted, [partId]: { day: save.day, plastic, pieces } },
    lastFitted: finished ? { ...save.lastFitted, [part.who]: save.day } : save.lastFitted,
    cracks: plastic === part.plastic ? save.cracks : [...save.cracks, { part: partId, day: save.day + 5 + Math.floor(roll * 5) }],
    cash: save.cash + (first ? part.pays : 0),
    open: first && part.opens && !save.open.includes(part.opens) ? [...save.open, part.opens] : save.open,
  }
}

/** The place's name, for a screen or a sentence. */
export function areaName(village: Village, id: AreaId): string {
  return village.areas.find(area => area.id === id)!.name
}
