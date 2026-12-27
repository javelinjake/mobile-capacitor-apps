import type { Block, Part, Village } from '../rules/types'
import { tallest } from '../bench/grid'
import { bestWay, filled, lowest } from '../bench/plate'
import { everyPart } from '../rules/items'

/**
 * Checks the blocks that go on a printer's plate. Everything small needs one, or a box with it in could never be laid out,
 * and a repair or a thing for a side quest could never share a plate. One that comes in several pieces has to be worth
 * turning over: they all go on lying down, and "Fill it for me" gets them all on and does not manage that.
 */
export function checkBlocks(village: Village): string[] {
  const { small: across, large } = village.rules.printers.plates
  const small = [...everyPart(village).filter(({ big, pieces }) => !big && !pieces), ...village.everyday]
  return [
    ...small.filter(({ block }) => !block).map(({ name }) => `${name} is small enough to share a plate, and has no block to lay on one`),
    ...[...everyPart(village), ...village.everyday].flatMap(({ name, block }) => block ? checkBlock(name, block, across) : []),
    ...everyPart(village).filter(({ big, block }) => big && block).map(({ name }) => `${name} is big and takes a whole plate, so it has no use for a block`),
    ...everyPart(village).flatMap(part => checkPieces(part, part.big ? large : across)),
  ]
}

function checkBlock(name: string, block: Block, size: number): string[] {
  const [across, along, up] = block
  return [
    ...block.every(side => Number.isInteger(side) && side > 0) ? [] : [`${name} has a block that is not in whole squares`],
    ...across <= size && along <= size ? [] : [`${name} has a block too big for a plate ${size} squares across`],
    ...up <= Math.min(across, along) ? [] : [`${name} has a block that does not start off lying down`],
  ]
}

function checkPieces({ name, plate, skills = [], eachPiece = [] }: Part, size: number): string[] {
  const asks = [...skills, ...eachPiece.flat()].includes('plate')
  if (!asks || !plate)
    return asks === (plate !== undefined) ? [] : [asks ? `${name} asks for “plate”, and nobody has said what pieces it comes in` : `${name} comes in pieces for a plate, and never asks for it`]
  const wrong = plate.flatMap(block => checkBlock(name, block, size))
  if (wrong.length > 0)
    return wrong
  const lazily = filled(size, plate)
  return [
    ...bestWay(size, plate) ? [] : [`${name} has pieces that never all go on lying down`],
    ...lazily ? [] : [`${name} has pieces that “Fill it for me” cannot get on`],
    ...lazily && tallest(lazily) <= lowest(plate) ? [`${name} has pieces that go on lying down by themselves, so there is nothing to work out`] : [],
  ]
}
