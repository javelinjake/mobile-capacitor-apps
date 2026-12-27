import type { PlateMove, PlatePiece } from '../bench/plate'
import type { Placed } from './packing'
import type { Laying, ToLay } from './plates'
import type { Box, FinishId, PlasticId, Plate, Save, Village } from './types'
import { roomFor, rowsTaken, squaresLeft, tallest, waysRound } from '../bench/grid'
import { plateSkill } from '../bench/plate'
import { goodWay } from './boxes'
import { createDice } from './dice'
import { blockOf } from './items'
import { packLazily, packWell, totalHeight } from './packing'
import { repairsToLay, restOf, stallThings, theGoodWay, withSpareSquares } from './plates'
import { plateSize } from './printers'
import { FOR_THE_STALL } from './printing'

/**
 * Laying plates out by hand: a box's things, some of them on a plate and some still beside it, and every move there is. A
 * page has one of these for as long as it is open. Nothing is in the save until it is handed in, so it can be left at any
 * time and nothing is lost but the moves.
 */

/** Something to go on a plate. `block` is the way it came and `now` is how it has been turned. */
export interface Loose extends ToLay {
  /** Its own number, for as long as this is spread out. */
  id: number
  now: ToLay['block']
  at: { plate: number, x: number, y: number } | null
}

export interface Spread {
  kind: Plate['kind']
  /** Squares along each side. */
  size: number
  plastic: PlasticId
  /** All of it is in this, and then all of it is for the stall. */
  finish?: FinishId
  /** How many plates there are to put things on. There is always one. */
  plates: number
  things: Loose[]
}

export type SpreadMove
  = | { do: 'put', thing: number, plate: number, x: number, y: number }
    | { do: 'turn', thing: number }
    /** Back beside the plate. */
    | { do: 'lift', thing: number }
    /** One plate more. */
    | { do: 'another' }
    /** "Fill it for me": the plate you are looking at first, and as many more as it takes. */
    | { do: 'fill', plate: number }
    /** Everything back beside it. */
    | { do: 'clear' }

const loose = (things: readonly ToLay[], from = 0): Loose[] => things.map((thing, index) => ({ ...thing, id: from + index, now: thing.block, at: null }))

/** These, to lay out for this kind of printer, with nothing on a plate yet. */
export function spreadOut(village: Village, save: Save, kind: Plate['kind'], plastic: PlasticId, things: readonly ToLay[], finish?: FinishId): Spread {
  return { kind, size: plateSize(village, save, kind), plastic, ...(finish ? { finish } : {}), plates: 1, things: loose(things) }
}

/** What a plate of it would be made in, as the queue has it. */
const madeIn = ({ kind, plastic, finish }: Spread): Pick<Laying, 'kind' | 'plastic' | 'finish'> => ({ kind, plastic, ...(finish ? { finish } : {}) })

/** What is still to be laid out of a box. */
export const spreadBox = (village: Village, save: Save, kind: Plate['kind'], box: Box): Spread => spreadOut(village, save, kind, box.plastic, restOf(village, save, box))

/** What is on one of the plates. */
export function thingsOn({ things }: Spread, plate: number): Placed<ToLay>[] {
  return things.flatMap(({ item, for: whoFor, now, at }) => at?.plate === plate ? [{ item, ...(whoFor === undefined ? {} : { for: whoFor }), x: at.x, y: at.y, block: now }] : [])
}

const allPlates = ({ plates }: Spread) => Array.from({ length: plates }, (_, plate) => plate)

/** Every plate with something on it, to put in the queue. */
export function layingsOf(spread: Spread): Laying[] {
  return allPlates(spread).map(plate => ({ ...madeIn(spread), things: thingsOn(spread, plate) })).filter(({ things }) => things.length > 0)
}

const isForBox = ({ for: whoFor }: ToLay) => whoFor !== undefined && whoFor !== FOR_THE_STALL

/** Out of the box, and on no plate yet. Something that you only added can stay where it is. */
export const leftOver = ({ things }: Spread): Loose[] => things.filter(thing => isForBox(thing) && !thing.at)

/** The next number nobody has. */
const nextId = ({ things }: Spread) => Math.max(-1, ...things.map(({ id }) => id)) + 1

const plateOf = ({ things }: Spread, thing: number) => things.find(({ id }) => id === thing)?.at?.plate ?? 0

/** The rules of the one plate at the bench, for one of these. */
function onOne(spread: Spread, plate: number, thing: number, move: (piece: number) => PlateMove): Spread {
  const near = spread.things.filter(({ at }) => !at || at.plate === plate)
  const index = near.findIndex(({ id }) => id === thing)
  if (index < 0)
    return spread
  const pieces = near.map(({ block, now, at }): PlatePiece => ({ block, now, at: at && { x: at.x, y: at.y } }))
  const before = { size: spread.size, pieces, isSettled: false }
  const after = plateSkill.move(before, move(index))
  if (after === before)
    return spread
  const { now, at } = after.pieces[index]!
  return { ...spread, things: spread.things.map(one => one.id === thing ? { ...one, now, at: at && { plate, ...at } } : one) }
}

/** Anything for the stall goes away again once it comes off. There are plenty more, and nobody is waiting for it. */
function tidied(spread: Spread): Spread {
  return { ...spread, things: spread.things.filter(({ at, for: whoFor }) => at !== null || whoFor !== FOR_THE_STALL) }
}

function filled(spread: Spread, plate: number): Spread {
  const left = leftOver(spread)
  if (left.length === 0)
    return spread
  // The last of the ones begun is filled up first, so the one you are looking at goes there.
  const order = [...allPlates(spread).filter(other => other !== plate), plate]
  const begun = order.map(number => spread.things.flatMap(({ id, at, now }) => at?.plate === number ? [{ id, block: now, x: at.x, y: at.y }] : []))
  const laid = packLazily(spread.size, left.map(({ id, block }) => ({ id, block })), begun)
  const where = new Map(laid.flatMap((things, index) => things.map(({ id, x, y, block }) => [id, { now: block, at: { plate: order[index] ?? index, x, y } }] as const)))
  return { ...spread, plates: laid.length, things: spread.things.map(thing => ({ ...thing, ...where.get(thing.id) })) }
}

/** The very same thing when the move changes nothing. */
export function spreadMoved(spread: Spread, move: SpreadMove): Spread {
  switch (move.do) {
    case 'put': return onOne(spread, move.plate, move.thing, piece => ({ do: 'put', piece, x: move.x, y: move.y }))
    case 'turn':
    case 'lift': {
      // Either of them can leave it beside the plate: there may be no room for it that way round.
      const after = onOne(spread, plateOf(spread, move.thing), move.thing, piece => ({ do: move.do, piece }))
      return after === spread ? spread : tidied(after)
    }
    case 'another': return canHaveAnother(spread) ? { ...spread, plates: spread.plates + 1 } : spread
    case 'fill': return filled(spread, move.plate)
    case 'clear': return spread.things.every(({ at }) => !at) ? spread : { ...tidied({ ...spread, things: spread.things.map(thing => ({ ...thing, now: thing.block, at: null })) }), plates: 1 }
  }
}

/** There is something to put on one, and none of the others is empty. */
export function canHaveAnother(spread: Spread): boolean {
  return leftOver(spread).length > 0 && allPlates(spread).every(plate => thingsOn(spread, plate).length > 0)
}

/** "The usual way", for a whole box, once you know how. Nothing when there is no usual way for what is left of one. */
export function theUsualSpread(village: Village, save: Save, spread: Spread, box: Box): Spread | null {
  const plates = theGoodWay(village, save, box, spread.kind)
  if (plates.length === 0)
    return null
  const things = plates.flatMap((laying, plate) => laying.things.map(({ block, x, y, ...thing }) => ({ ...thing, block: blockOf(village, thing.item)!, now: block, at: { plate, x, y } })))
  return { ...spread, plates: plates.length, things: things.map((thing, id) => ({ ...thing, id })) }
}

/** A repair that is on a plate with everything else. */
export const isRepairOn = ({ for: whoFor, at }: Loose): boolean => whoFor === undefined && at !== null

/**
 * What somebody who is good at this would get what is left of the box down to on these plates, in squares of height and all
 * of them together. With a repair on as well, that is what it goes by, because it might be thicker than anything in the box.
 */
export function quickest(village: Village, save: Save, spread: Spread, box: Box): number {
  const things = spread.things.filter(thing => isForBox(thing) || isRepairOn(thing))
  if (things.length === box.pieces.length && things.every(isForBox))
    return totalHeight(goodWay(village, save, box, spread.kind))
  return totalHeight(packWell(spread.size, things.map(({ block }) => ({ block })), createDice(save, `the rest of ${box.id}`)))
}

/**
 * What else could go on: a repair, whatever it ought to be made in, or something for the stall. Never more than there is
 * room for, and never a repair in a finish.
 */
export function whatElse(village: Village, save: Save, spread: Spread, plate: number): { repairs: ToLay[], forTheStall: ToLay[] } {
  if (squaresLeft(spread.size, thingsOn(spread, plate)) === 0)
    return { repairs: [], forTheStall: [] }
  const isOn = (item: string) => spread.things.some(thing => thing.item === item && thing.for === undefined)
  const room = withGapsFilled(village, save, { ...spread, things: spread.things.filter(({ at }) => at) }, plate)
  return {
    repairs: spread.finish ? [] : repairsToLay(village, save).filter(({ item }) => !isOn(item)),
    forTheStall: room.things.length > spread.things.filter(({ at }) => at).length ? stallThings(village, save, spread.plastic) : [],
  }
}

/** One more thing, put where it takes no longer if there is anywhere like that, and beside the plate if there is no room at all. */
export function withOneMore(spread: Spread, plate: number, thing: ToLay): Spread {
  const on = thingsOn(spread, plate)
  const rows = rowsTaken(spread.size, on)
  const height = Math.max(1, tallest(on))
  const now = waysRound(thing.block).toSorted((one, other) => Number(one[2] > height) - Number(other[2] > height)).find(way => roomFor(rows, way))
  const at = now ? { plate, ...roomFor(rows, now)! } : null
  return { ...spread, things: [...spread.things, { ...thing, id: nextId(spread), now: now ?? thing.block, at }] }
}

/** The squares with nothing on them, filled up for the stall, and no higher than what is on there already. */
export function withGapsFilled(village: Village, save: Save, spread: Spread, plate: number): Spread {
  const [on, elsewhere] = [thingsOn(spread, plate), allPlates(spread).filter(other => other !== plate).map(other => thingsOn(spread, other))]
  // What is for the stall on the other plates counts, or there would be more of it than anybody could sell.
  const withOthers = { ...save, plates: [...save.plates, ...elsewhere.map((things, index): Plate => ({ id: `${index}`, ...madeIn(spread), things }))] }
  const more = withSpareSquares(village, withOthers, { ...madeIn(spread), things: on }).things.slice(on.length)
  if (more.length === 0)
    return spread
  const from = nextId(spread)
  return { ...spread, things: [...spread.things, ...more.map(({ x, y, block, ...thing }, index): Loose => ({ ...thing, id: from + index, block: blockOf(village, thing.item)!, now: block, at: { plate, x, y } }))] }
}
