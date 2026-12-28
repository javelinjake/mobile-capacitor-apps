import type { Block, Part, PlasticId, Save, Village } from './types'
import { PLATE } from '../bench/numbers'
import { ODD_TIN } from '../daily/numbers'
import { madeForADay } from './big-day-set-ups'
import { gifts } from './far-gifts'
import { findPiece } from './plan-list'
import { rules } from './village'

/** Everything that can come off a printer: the 60 parts, the other sets, the everyday things that are only ever sold, what you have drawings of, what you make for a big day, and the pieces of the village plans. */
export interface Item {
  id: string
  name: string
  plastic: PlasticId
  minutes: number
  sells: number
  big: boolean
}

export const PRINTS_A_SPOOL = rules.plastic.printsInASpool
/** Prints' worth of plastic in a big part. */
export const BIG_USES = rules.plastic.printsForABigPart

/** Every job there is: the sixty on the pegboard first, then everything that is not on it. */
export function everyPart({ parts, extras }: Village): Part[] {
  return [...parts, ...extras]
}

/** Every job by its id, made once for a village. The rules look one up thousands of times in a day, and there are more every chapter. */
const byId = new WeakMap<Village, Map<string, Part>>()
function partsById(village: Village): Map<string, Part> {
  const made = byId.get(village) ?? new Map(everyPart(village).toReversed().map(part => [part.id, part]))
  byId.set(village, made)
  return made
}

export function find(village: Village, id: string): Part {
  const part = partsById(village).get(id)
  if (!part)
    throw new Error(`No part called ${id}`)
  return part
}

/** One of the everyday things, or one of the drawings: nobody's job. */
const notAPart = ({ everyday, designs }: Village, id: string) => everyday.find(candidate => candidate.id === id) ?? designs.find(candidate => candidate.id === id)

/** A piece of a plan is only ever on a plate, which takes as long as the tallest thing on it. */
const minutesFor = ([, , tall]: Block) => tall * PLATE.squareTakes

export function findItem(village: Village, id: string): Item {
  if (id === ODD_TIN.id)
    return ODD_TIN
  const gift = gifts.find(one => one.id === id)
  if (gift)
    return gift
  const forNobody = notAPart(village, id)
  if (forNobody)
    return { ...forNobody, big: false }
  const piece = findPiece(id)
  if (piece)
    return { ...piece, plastic: 'PLA', minutes: minutesFor(piece.block), sells: 0, big: false }
  const forADay = madeForADay(id)
  return forADay ? { ...forADay, sells: 0, big: false } : find(village, id)
}

/** The room something you sell takes on a plate, lying the way it comes. Nothing for a big one, which has a plate to itself. */
export function blockOf(village: Village, id: string): Block | undefined {
  return (findPiece(id) ?? notAPart(village, id) ?? find(village, id)).block
}

/** Prints' worth of plastic one print uses. */
export function uses(item: { big: boolean }): number {
  return item.big ? BIG_USES : 1
}

function isFinished(save: Save, part: Part): boolean {
  return (save.fitted[part.id]?.pieces ?? 0) >= (part.pieces ?? 1)
}

/** Fitted, with every piece in place. A part that later cracks still counts, so a wrong plastic never shuts anything. */
export function isDone(village: Village, save: Save, id: string): boolean {
  return isFinished(save, find(village, id))
}

/** How many of the 60 are fitted. */
export function countFitted(village: Village, save: Save): number {
  return village.parts.filter(part => isFinished(save, part)).length
}

/** The parts on your pegboard you can sell copies of. Never the lens gear: there is one lighthouse. */
export function pegboard(village: Village, save: Save): Part[] {
  return village.parts.filter(part => !part.pieces && isFinished(save, part))
}

/** Everything people order from you today: the pegboard and the everyday things. What else you could put on the stall is `sparesToPrint`. Big ones only with a printer that can make them. */
export function forSale(village: Village, save: Save): Item[] {
  const hasLarge = save.printers.some(({ kind }) => kind === 'large')
  return [...pegboard(village, save).filter(({ big }) => !big || hasLarge), ...village.everyday.map(({ id }) => findItem(village, id))]
}

/** What a copy is made in: whatever it was last fitted in, right or wrong, or the everyday thing's own. */
export function salePlastic(village: Village, save: Save, id: string): PlasticId {
  return save.fitted[id]?.plastic ?? findItem(village, id).plastic
}
