import type { Box, FinishId, Job, OnPlate, PlasticId, Plate, Print, Save, SkillId, Village, WhyNot } from './types'
import { isATurnOf, isLaidRight, markTaken, roomFor, rowsTaken, tallest, waysRound } from '../bench/grid'
import { PLATE } from '../bench/numbers'
import { cameOut, toSettle } from '../bench/settling'
import { momentFor } from '../bench/skills'
import { drawnFor, goodWay, stillToLay, thingsIn } from './boxes'
import { copyKey, countInTheBox, FINISHES_ARE, isLumpyNow, printsLeft, takenOff } from './finishes'
import { blockOf, find, salePlastic } from './items'
import { stillToPrint } from './jobs'
import { onTheMill } from './mill-power'
import { packLazily, totalHeight } from './packing'
import { everyBox } from './plans'
import { ownPrinters, plateSize, printing } from './printers'
import { FOR_THE_STALL, hasStall, isQuiet, printerCalled, seenTo, sparesToPrint, withJob, withPatterns } from './printing'
import { stallSells } from './rewards'

/** Plates: what can go on one, laying some out, and the queue they wait in until there is a printer for each. */

/** Something that could go on a plate. Whose it is goes by `for`, as it does for a print. */
export type ToLay = Pick<OnPlate, 'item' | 'for' | 'block'>
/** A plate somebody is laying out. It has a name once it is in the queue. */
export type Laying = Omit<Plate, 'id'>

/** What is still to be laid out of a box. */
export function restOf(village: Village, save: Save, box: Box): ToLay[] {
  const left = stillToLay(save, box)
  return thingsIn(village, box).filter(({ item }) => {
    const index = left.indexOf(item)
    if (index >= 0)
      left.splice(index, 1)
    return index >= 0
  })
}

/**
 * The repairs that can share a plate with something: measured, and still to print. Not a big one, and not one of those
 * that come in several pieces, which fill a plate by themselves. Nor one where which way up it goes is the whole question:
 * on a plate with other things, everything gets turned whichever way there is room for.
 */
export function repairsToLay(village: Village, save: Save): ToLay[] {
  return save.asked.flatMap((item) => {
    const { block, plate, way } = find(village, item)
    return block && !plate && !way && save.measured.includes(item) && stillToPrint(village, save, item) > 0 ? [{ item, block }] : []
  })
}

/** What you could drop in a spare corner for the stall, in this plastic. Nothing until there is one: before that, a drawing is printed by itself. */
export function stallThings(village: Village, save: Save, plastic: PlasticId): ToLay[] {
  if (!hasStall(save))
    return []
  return sparesToPrint(village, save).flatMap(({ id: item }) => {
    const block = blockOf(village, item)
    return block && salePlastic(village, save, item) === plastic ? [{ item, for: FOR_THE_STALL, block }] : []
  })
}

/** "Fill it for me": what is left of a box, the lazy way. It is always all of it, on as many plates as that takes. */
export function fillForMe(village: Village, save: Save, box: Box, kind: Plate['kind']): Laying[] {
  return packLazily(plateSize(village, save, kind), restOf(village, save, box)).map(things => ({ kind, plastic: box.plastic, things }))
}

/** The good way, for somebody who has done it often enough to have a usual way. Only for the whole of a box. */
export function theGoodWay(village: Village, save: Save, box: Box, kind = drawnFor(box)): Laying[] {
  const isWhole = stillToLay(save, box).length === box.pieces.length
  return isWhole ? goodWay(village, save, box, kind).map(things => ({ kind, plastic: box.plastic, things })) : []
}

const isForTheStall = (thing: { for?: string }) => thing.for === FOR_THE_STALL

/**
 * Fills the spare squares with things for the stall, no higher than what is on the plate already, so that none of it takes
 * a minute longer. A plate with nothing on it is filled with things lying down. Whatever the stall has fewest of goes on
 * first, and the dearest of those, up to as many as it sells in an evening. There are only a few prints on a finish, so it
 * never puts on more than there are of those.
 */
export function withSpareSquares(village: Village, save: Save, laying: Laying): Laying {
  const height = Math.max(1, tallest(laying.things))
  const rows = rowsTaken(plateSize(village, save, laying.kind), laying.things)
  const things = [...laying.things]
  const coming = [...printing(save).map(print => ({ item: print.part, for: print.for })), ...save.plates.flatMap(plate => plate.things), ...things].filter(isForTheStall)
  const count = new Map(stallThings(village, save, laying.plastic).map(({ item }) => [item, countInTheBox(save, item) + coming.filter(thing => thing.item === item).length]))
  const wanted = stallSells(save) - Object.values(save.stock).reduce((sum, number) => sum + number, 0) - coming.length
  let room = laying.finish ? Math.min(wanted, printsLeft(save, laying) - things.length) : wanted
  let choices = stallThings(village, save, laying.plastic).sort((a, b) => count.get(a.item)! - count.get(b.item)!)
  while (room > 0 && choices.length > 0) {
    const thing = choices.reduce((best, one) => count.get(one.item)! < count.get(best.item)! ? one : best)
    const block = waysRound(thing.block).find(way => way[2] <= height && roomFor(rows, way))
    if (!block) {
      choices = choices.filter(one => one !== thing)
      continue
    }
    const placed = { ...thing, ...roomFor(rows, block)!, block }
    markTaken(rows, placed)
    things.push(placed)
    count.set(thing.item, count.get(thing.item)! + 1)
    room--
  }
  return { ...laying, things }
}

/** Why some plates cannot go in the queue as they are. */
export type WhyNotLay = 'nothing' | 'no-printer' | 'does-not-fit' | 'other-plastic' | 'not-wanted'

/** Everything on a set of plates that is for one box, one repair or the stall is something that is wanted, and in the right plastic. */
function whyNotWanted(village: Village, save: Save, layings: readonly Laying[]): WhyNotLay | null {
  /** What nobody has laid out yet. A thing is crossed off as it is found, so the same one is never on two plates. */
  const boxes = everyBox(save)
  const left = [...boxes.flatMap(box => restOf(village, save, box)), ...repairsToLay(village, save)]
  for (const { plastic, finish, things } of layings) {
    if (finish && (plastic !== FINISHES_ARE || !things.every(isForTheStall)))
      return 'other-plastic'
    const extras = stallThings(village, save, plastic)
    for (const thing of things) {
      const isIt = (one: ToLay) => one.item === thing.item && one.for === thing.for && isATurnOf(one.block, thing.block)
      if (isForTheStall(thing)) {
        if (!extras.some(isIt))
          return 'not-wanted'
        continue
      }
      const index = left.findIndex(isIt)
      if (index < 0)
        return 'not-wanted'
      if (thing.for && boxes.find(({ id }) => id === thing.for)!.plastic !== plastic)
        return 'other-plastic'
      left.splice(index, 1)
    }
  }
  return null
}

export function whyNotLay(village: Village, save: Save, layings: readonly Laying[]): WhyNotLay | null {
  if (layings.length === 0 || layings.some(({ things }) => things.length === 0))
    return 'nothing'
  if (layings.some(({ kind }) => kind === 'large') && !ownPrinters(save).some(({ kind }) => kind === 'large'))
    return 'no-printer'
  if (!layings.every(({ kind, things }) => isLaidRight(plateSize(village, save, kind), things)))
    return 'does-not-fit'
  return whyNotWanted(village, save, layings)
}

/** The boxes that are on these plates from beginning to end. */
function wholeBoxesOn(save: Save, layings: readonly Laying[]): Box[] {
  const onThem = layings.flatMap(({ things }) => things)
  return everyBox(save).filter(({ id, pieces }) => onThem.filter(thing => thing.for === id).length === pieces.length)
}

/**
 * There is a whole box on them, in no longer than the good way takes on plates of this size. What else is on them makes no
 * odds, as long as it takes no longer.
 */
export function isPackedNeatly(village: Village, save: Save, layings: readonly Laying[]): boolean {
  const whole = wholeBoxesOn(save, layings)
  const kind = layings.some(laying => laying.kind === 'large') ? 'large' : 'small'
  return whole.length > 0 && totalHeight(layings.map(({ things }) => things)) <= whole.reduce((sum, box) => sum + totalHeight(goodWay(village, save, box, kind)), 0)
}

/** Puts these plates in the queue, in this order. A box that is packed neatly is down as a neat one. */
export function layOut(village: Village, save: Save, layings: readonly Laying[]): Save {
  if (whyNotLay(village, save, layings))
    return save
  const next = Math.max(0, ...save.plates.map(({ id }) => Number(id.replace('plate-', '')) || 0)) + 1
  const plates = layings.map((laying, index): Plate => ({ id: `plate-${next + index}`, ...laying }))
  const neat = isPackedNeatly(village, save, layings) ? wholeBoxesOn(save, layings) : []
  return {
    ...save,
    plates: [...save.plates, ...plates],
    boxes: neat.length > 0 ? save.boxes.map(box => neat.includes(box) ? { ...box, isNeat: true } : box) : save.boxes,
    // You have met this now.
    skills: { ...save.skills, plate: save.skills.plate ?? 0 },
  }
}

/** Everything on it is beside the plate again, to be laid out some other way. */
export function putBack(save: Save, plateId: string): Save {
  const plate = save.plates.find(({ id }) => id === plateId)
  if (!plate)
    return save
  const undone = ({ isNeat, ...box }: Box): Box => isNeat && !plate.things.some(thing => thing.for === box.id) ? { ...box, isNeat } : box
  return { ...save, plates: save.plates.filter(other => other !== plate), boxes: save.boxes.map(undone) }
}

/** Three hours for each square of the tallest thing on it, and less once you have the old patterns, or on the printer that runs off the mill. */
export function plateMinutes(village: Village, save: Save, things: readonly Pick<OnPlate, 'block'>[], printerId?: string): number {
  return onTheMill(save, printerId, withPatterns(village, save, tallest(things) * PLATE.squareTakes))
}

/** Why this plate cannot start on this printer, or null when it can. The travelling one never takes a plateful. */
export function whyNotPlate(village: Village, save: Save, printerId: string, laying: Laying): WhyNot | null {
  const { kind, things } = laying
  const printer = printerCalled(save, printerId)
  if (printer.job)
    return 'busy'
  if (printer.kind === 'travelling' || (kind === 'large' && printer.kind === 'small'))
    return 'too-big'
  if (printsLeft(save, laying) < things.length)
    return 'no-plastic'
  return isQuiet(village, save) ? 'quiet' : null
}

/**
 * What is left to settle at the bench about the repairs on a plate, before it starts on this printer. Once you have said to
 * print them as they are, that is only a first layer, which goes down as the print starts.
 */
export function toSettleOn(village: Village, save: Save, { things }: Laying, printerId?: string, isAsItIs = false): { part: string, skill: SkillId }[] {
  return things.filter(thing => thing.for === undefined)
    .flatMap(({ item }) => toSettle(village, save, item, printerId).map(skill => ({ part: item, skill })))
    .filter(({ skill }) => !isAsItIs || momentFor(skill) === 'starting')
}

/** What each thing on a plate would look like if it started now, by the names that pictures go by. The lumps are used first. */
export function looksOn({ beach }: Pick<Save, 'beach'>, { finish, things }: { finish?: FinishId, things: readonly { item: string }[] }): string[] {
  return things.map(({ item }, index) => copyKey({ item, finish, ...(finish === 'beach' && index < (beach.lumpy ?? 0) ? { isLumpy: true } : {}) }))
}

/**
 * Starts a plate from the queue. What you settled at the bench about a repair goes with it, as it does by itself. The
 * repairs go first, so that a printer with one on it says so. In your own filament from the beach the lumps go first too,
 * so a plate can have some of each on it.
 */
export function startPlate(village: Village, save: Save, printerId: string, plateId: string): Save {
  const plate = save.plates.find(({ id }) => id === plateId)
  if (!plate || whyNotPlate(village, save, printerId, plate))
    return save
  const { plastic, finish, things } = plate
  let left = save
  const on = [...things].sort((a, b) => Number(a.for !== undefined) - Number(b.for !== undefined)).map(({ item, for: whoFor, x, y, block }) => {
    const print: Print = whoFor
      ? { part: item, plastic, for: whoFor, ...(finish ? { finish } : {}), ...(isLumpyNow(left, finish) ? { isLumpy: true } : {}) }
      : { part: item, plastic, ...cameOut(village, save, item, printerId) }
    left = { ...left, ...takenOff(village, left, print) }
    return { print, x, y, block }
  })
  const takes = plateMinutes(village, save, things, printerId)
  const job: Job = { ...on[0]!.print, left: takes, takes, plate: on }
  const isRepair = (id: string) => things.some(thing => thing.item === id && thing.for === undefined)
  const after = withJob(left, printerId, job)
  return {
    ...after,
    plates: save.plates.filter(other => other !== plate),
    settled: Object.fromEntries(Object.entries(save.settled).filter(([id]) => !isRepair(id))),
    printers: on.reduce((printers, { print }) => seenTo(printers, printerId, print), after.printers),
  }
}

/** The first in the queue that this printer could start now. One that waits for plastic or a bigger printer holds up nobody behind it. */
export function nextPlateFor(village: Village, save: Save, printerId: string): Plate | undefined {
  return save.plates.find(plate => whyNotPlate(village, save, printerId, plate) === null)
}
