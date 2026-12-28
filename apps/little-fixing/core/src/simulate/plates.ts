import type { Laying } from '../rules/plates'
import type { Box, Printer, Save, Village } from '../rules/types'
import type { Kind } from './kinds'
import { roomFor, rowsTaken, tallest, waysRound } from '../bench/grid'
import { boxesToday, boxesToLay, boxStage, stillToLay } from '../rules/boxes'
import { BEDTIME, dayName } from '../rules/calendar'
import { FINISHES_ARE, printsLeft } from '../rules/finishes'
import { find } from '../rules/items'
import { stillToPrint } from '../rules/jobs'
import { fillForMe, layOut, nextPlateFor, repairsToLay, restOf, startPlate, theGoodWay, withSpareSquares } from '../rules/plates'
import { ownPrinters, plateSize } from '../rules/printers'
import { hasStall, startSale } from '../rules/printing'
import { plasticFor } from './kinds'
import { boxesForPlans } from './plans'

/** What each kind of player does about boxes: how they lay them out, and when a plate goes on. */

/** From this time of day whatever goes on is for the morning, and there is no keeping a printer back for anything. */
export const LAST_ROUND = BEDTIME - 60

export const idlePrinters = (save: Save): Printer[] => ownPrinters(save).filter(({ job }) => !job)

const isBigWaiting = (village: Village, save: Save) => save.asked.some(id => find(village, id).big && stillToPrint(village, save, id) > 0)

/** When somebody who takes few of them looks in the book. */
const BOX_DAYS = ['Monday', 'Thursday']

const isBegun = ({ pieces }: Box) => pieces.some(({ isDone }) => isDone)

/** How many more somebody who does half of them takes on today: half of what a morning brings, and the odd one every other day. */
function halfOfToday(village: Village, save: Save): number {
  const share = Math.floor((boxesToday(village, save) + save.day % 2) / 2)
  const posted = save.today.find(({ what }) => what === 'posted')?.count ?? 0
  return Math.max(0, share - posted - save.boxes.filter(box => isBegun(box) || boxStage(save, box) !== 'to-lay').length)
}

/** The boxes this player means to do: every one in the book, half of them, two a week, or none. One that is begun is finished, whatever the day is. */
export function boxesTheyDo(village: Village, save: Save, { plates, boxes }: Kind): Box[] {
  if (plates === 'none')
    return []
  const toLay = boxesToLay(save)
  if (!boxes)
    return toLay
  const more = boxes === 'half' ? halfOfToday(village, save) : Number(BOX_DAYS.includes(dayName(save.day)))
  return boxes === 'half'
    ? [...toLay.filter(isBegun), ...toLay.filter(box => !isBegun(box)).slice(0, more)]
    : toLay.filter((box, index) => isBegun(box) || index < more)
}

/** The ones a plate can go on. While somebody is waiting for something they keep one back for it, and a large one for something big. */
export function printersForPlates(village: Village, save: Save): Printer[] {
  const idle = idlePrinters(save)
  const free = isBigWaiting(village, save) ? idle.filter(({ kind }) => kind !== 'large') : idle
  const isWaiting = save.minute < LAST_ROUND && save.asked.some(id => !find(village, id).big && stillToPrint(village, save, id) > 0)
  // Small ones first: what is kept back is the last of them, and a large plate only goes on a large one.
  return free.toSorted((a, b) => Number(a.kind === 'large') - Number(b.kind === 'large')).slice(isWaiting ? 1 : 0)
}

/** A repair that no printer has got to goes in a corner of a plate, if there is one that makes it no taller. In the plastic they would have picked for it by itself, right or wrong, or not at all. */
function withRepairs(village: Village, save: Save, kind: Kind, laying: Laying): Laying {
  const things = [...laying.things]
  for (const repair of repairsToLay(village, save)) {
    const rows = rowsTaken(plateSize(village, save, laying.kind), things)
    const block = plasticFor(village, kind, repair.item) === laying.plastic ? waysRound(repair.block).find(way => way[2] <= tallest(things) && roomFor(rows, way)) : undefined
    if (block)
      things.push({ ...repair, ...roomFor(rows, block)!, block })
  }
  return { ...laying, things }
}

/** The plates this player would make of what is left of a box, or nothing when it is one they leave alone. */
function platesFor(village: Village, save: Save, kind: Kind, box: Box): Laying[] {
  const { plates } = kind
  if (plates === 'none')
    return []
  const hasLarge = ownPrinters(save).some(({ kind }) => kind === 'large')
  const asItComes = fillForMe(village, save, box, box.isLarge && hasLarge ? 'large' : 'small')
  if (plates === 'filled')
    return asItComes
  const best = plates === 'well' ? theGoodWay(village, save, box) : []
  const [first, ...rest] = best.length > 0 ? best : asItComes
  return first ? [plates === 'well' ? withRepairs(village, save, kind, first) : first, ...rest].map(laying => withSpareSquares(village, save, laying)) : []
}

const needs = (layings: readonly Laying[]) => layings.reduce((sum, { things }) => sum + things.length, 0)

/** Whether there is the plastic for all of it. Whatever the stall can spare is left off before the box goes without. */
function affordable(save: Save, layings: Laying[]): Laying[] {
  const has = (some: readonly Laying[]) => some.every(({ plastic }) => save.spools[plastic] >= needs(some))
  if (has(layings))
    return layings
  const plain = layings.map(laying => ({ ...laying, things: laying.things.filter(thing => thing.for !== 'stall') }))
  return has(plain) ? plain : []
}

/** Starts what is in the queue, on whatever is free for it. */
function startQueue(village: Village, save: Save): Save {
  let after = save
  for (const { id } of printersForPlates(village, save)) {
    const plate = nextPlateFor(village, after, id)
    after = plate ? startPlate(village, after, id, plate.id) : after
  }
  return after
}

/** Boxes, oldest first, as long as there is a printer for the first plate of each. A big thing in one goes on by itself. */
export function startBoxes(village: Village, save: Save, kind: Kind): Save {
  if (kind.plates === 'none' && !kind.buildsPlans)
    return save
  let after = startQueue(village, save)
  for (const box of boxesTheyDo(village, save, kind)) {
    if (printersForPlates(village, after).length <= after.plates.length)
      return after
    after = startBigThings(village, after, box)
    after = startQueue(village, layOut(village, after, affordable(after, platesFor(village, after, kind, box))))
  }
  // Nobody is waiting for these, so they go on what is left.
  for (const box of boxesForPlans(after, kind).filter(one => stillToLay(after, one).length > 0)) {
    if (printersForPlates(village, after).length <= after.plates.length)
      return after
    after = startQueue(village, layOut(village, after, affordable(after, fillForMe(village, after, box, 'small'))))
  }
  return after
}

function startBigThings(village: Village, save: Save, box: Box): Save {
  const small = restOf(village, save, box).map(({ item }) => item)
  let after = save
  for (const item of stillToLay(save, box).filter(id => !small.includes(id))) {
    for (const { id } of printersForPlates(village, after).filter(({ kind }) => kind === 'large').slice(0, 1))
      after = startSale(village, after, id, item, box.id)
  }
  return after
}

/** A plate of nothing but things for the stall, for somebody with a printer to spare who lays plates out by hand. */
export function startForStall(village: Village, save: Save, { plates }: Kind): Save {
  if (!hasStall(save) || plates === 'filled' || plates === 'none' || save.plates.length > 0)
    return save
  const [printer] = printersForPlates(village, save)
  if (!printer)
    return save
  // Their own filament from the beach first, when there is any: it sells for more.
  const spools: Pick<Laying, 'plastic' | 'finish'>[] = [{ plastic: FINISHES_ARE, finish: 'beach' }, ...village.plastics.map(({ id }) => ({ plastic: id }))]
  const best = spools.map(spool => withSpareSquares(village, save, { kind: 'small', ...spool, things: [] }))
    .filter(laying => laying.things.length > 0 && printsLeft(save, laying) >= laying.things.length)
    .toSorted((a, b) => b.things.length - a.things.length)[0]
  return best ? startQueue(village, layOut(village, save, [best])) : save
}

/** Plates there are to get through: the ones in the queue, and what the boxes in the book would come to. */
export function platesWaiting(village: Village, save: Save, kind: Kind): number {
  return kind.plates === 'none' ? 0 : save.plates.length + boxesTheyDo(village, save, kind).reduce((sum, box) => sum + fillForMe(village, save, box, 'small').length, 0)
}
