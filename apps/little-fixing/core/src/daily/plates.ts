import type { Rng } from '@ld/utils/random/rng'
import type { Laid } from '../bench/grid'
import type { PlateState } from '../bench/plate'
import type { Block } from '../rules/types'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { emptyRows, fitsAt, markTaken, tallest, waysRound } from '../bench/grid'
import { filled, lowest } from '../bench/plate'
import { PLATES as RULES } from './numbers'

/**
 * A plate to pack, made up from a seed: some pieces that all go on lying down in one way and no other. Turning the whole
 * plate round, or holding it up to a mirror, is the same way, and so is swapping two pieces that are the same.
 */

export interface Packing {
  size: number
  /** As you are handed them. */
  blocks: Block[]
  /** The one best way, a place for each piece in turn. */
  answer: Laid[]
}

/** A plate with the pieces beside it. */
export function besideThePlate({ size, blocks }: Pick<Packing, 'size' | 'blocks'>): PlateState {
  return { size, pieces: blocks.map(block => ({ block, now: block, at: null })), isSettled: false }
}

/** "Show me one": the first piece that is not where it goes, put there. Whatever is in its way is beside the plate again. */
export function withOneRight(state: PlateState, { answer }: Pick<Packing, 'answer'>): PlateState {
  const isRight = ({ at, now }: PlateState['pieces'][number], { x, y, block }: Laid) => at?.x === x && at.y === y && now.every((side, index) => side === block[index])
  const next = state.pieces.findIndex((piece, index) => !isRight(piece, answer[index]!))
  const place = answer[next]
  if (!place)
    return state
  return {
    ...state,
    pieces: state.pieces.map((piece, index) => {
      if (index === next)
        return { ...piece, now: place.block, at: { x: place.x, y: place.y } }
      return piece.at && !fitsAt(state.size, [place], { ...piece.at, block: piece.now }) ? { ...piece, at: null } : piece
    }),
  }
}

/** The same piece, whichever way round it is handed to you. */
const pieceOf = (block: Block) => [...block].sort((one, other) => one - other).join('x')

const TURNS: ((x: number, y: number, across: number, along: number, size: number) => [number, number, number, number])[] = [
  (x, y, across, along) => [x, y, across, along],
  (x, y, across, along, size) => [size - x - across, y, across, along],
  (x, y, across, along, size) => [x, size - y - along, across, along],
  (x, y, across, along, size) => [size - x - across, size - y - along, across, along],
]

/** What a packing looks like, whichever way round the plate is. */
function pictureOf(size: number, laid: readonly Laid[]): string {
  const pictures = TURNS.flatMap((turn) => {
    const placed = laid.map(({ x, y, block }) => ({ piece: pieceOf(block), up: block[2], at: turn(x, y, block[0], block[1], size) }))
    const straight = placed.map(({ piece, up, at: [x, y, across, along] }) => [y, x, along, across, up, piece].join(','))
    const onItsSide = placed.map(({ piece, up, at: [x, y, across, along] }) => [x, y, across, along, up, piece].join(','))
    return [straight, onItsSide].map(squares => squares.sort().join(' '))
  })
  return pictures.sort()[0]!
}

/**
 * Every different way to get all of the pieces on, as low as the thickest of them will go. It goes along the plate a square
 * at a time, and each is the corner of a piece or is left empty. It gives up looking once it has `enough`.
 */
export function bestWays(size: number, blocks: readonly Block[], enough = Infinity): Laid[][] {
  const low = lowest(blocks)
  const lyings = blocks.map(block => waysRound(block).filter(([across, along, up]) => up <= low && across <= size && along <= size))
  const names = blocks.map(pieceOf)
  const found = new Map<string, Laid[]>()
  const rows = emptyRows(size)
  const laid: (Laid | null)[] = blocks.map(() => null)

  const go = (from: number, left: number, empty: number) => {
    if (left === 0) {
      const way = laid.map(one => one!)
      found.set(pictureOf(size, way), way)
      return
    }
    let square = from
    while (square < size * size && rows[Math.floor(square / size)]! & (1 << square % size))
      square += 1
    if (square >= size * size)
      return
    const [x, y] = [square % size, Math.floor(square / size)]
    const tried = new Set<string>()
    for (const [index, ways] of lyings.entries()) {
      if (laid[index] || tried.has(names[index]!))
        continue
      tried.add(names[index]!)
      for (const block of ways) {
        const one = { x, y, block }
        if (!hasRoom(rows, one))
          continue
        const before = [...rows]
        markTaken(rows, one)
        laid[index] = one
        go(square + 1, left - 1, empty)
        laid[index] = null
        rows.splice(0, size, ...before)
        if (found.size >= enough)
          return
      }
    }
    if (empty > 0)
      go(square + 1, left, empty - 1)
  }
  const spare = squaresOver(size, blocks)
  if (spare >= 0)
    go(0, blocks.length, spare)
  return [...found.values()]
}

/** Squares left empty when every piece takes up as few as it can, at the lowest they all go. */
function squaresOver(size: number, blocks: readonly Block[]): number {
  const low = lowest(blocks)
  const fewest = (block: Block) => Math.min(...waysRound(block).filter(([, , up]) => up <= low).map(([across, along]) => across * along))
  return blocks.reduce((left, block) => left - fewest(block), size * size)
}

function hasRoom(rows: readonly number[], { x, y, block: [across, along] }: Laid): boolean {
  const squares = ((1 << across) - 1) << x
  return x + across <= rows.length && y + along <= rows.length && rows.slice(y, y + along).every(row => (row & squares) === 0)
}

/** One best way, and "Fill it for me" does not find it. */
export function isAPuzzle({ size, blocks }: Pick<Packing, 'size' | 'blocks'>): boolean {
  if (squaresOver(size, blocks) > RULES.mostSquaresOver)
    return false
  const lazily = filled(size, blocks)
  return !(lazily && tallest(lazily) <= lowest(blocks)) && bestWays(size, blocks, 2).length === 1
}

/** One that is known to work, for the seed that never comes. */
export const SPARE: Pick<Packing, 'size' | 'blocks'> = { size: 7, blocks: [[6, 4, 2], [1, 3, 2], [1, 1, 6], [5, 2, 2], [1, 1, 6]] }

/** The same plate for the same seed, on every phone. */
export function makePacking(seed: number): Packing {
  const dice = createRng(hashSeed(seed, 'plate'))
  for (let tries = 0; tries < RULES.tries; tries++) {
    const made = tryOne(dice)
    if (made && isAPuzzle(made))
      return withMore(dice, made)
  }
  // One in about four thousand is a puzzle, so this is never reached.
  return { ...SPARE, answer: bestWays(SPARE.size, SPARE.blocks, 1)[0]! }
}

const FEWEST_PIECES = Math.min(...Object.keys(RULES.pieces).map(Number))
const MOST_PIECES = Math.max(...Object.keys(RULES.pieces).map(Number))

/** A plate cut up into pieces with nothing left over, each some way thick, and then handed over any way round. */
function tryOne(dice: Rng): Packing | null {
  const size = dice.pick(RULES.sides)
  const cut = cutUp(dice, size)
  if (!cut || hasAStraightCut(size, cut))
    return null
  const thickest = dice.int(RULES.thickest.least, RULES.thickest.most)
  const answer = dice.shuffle(cut).map(({ x, y, across, along }, index): Laid => ({ x, y, block: [across, along, index === 0 ? thickest : dice.int(1, thickest)] }))
  return { size, blocks: answer.map(({ block }) => handedOver(dice, block)), answer }
}

/** Some of the pieces in two halves, one at a time, as long as there is still only the one way. */
function withMore(dice: Rng, small: Packing): Packing {
  const wanted = Number(Object.keys(RULES.pieces)[dice.weighted(Object.values(RULES.pieces))])
  let packing = small
  for (const whole of dice.shuffle(small.blocks)) {
    if (packing.blocks.length >= wanted)
      return packing
    const blocks = packing.blocks.flatMap(block => block === whole ? inHalves(block, lowest(small.blocks)) : [block])
    if (blocks.length > packing.blocks.length && isAPuzzle({ size: small.size, blocks }))
      packing = { size: small.size, blocks, answer: bestWays(small.size, blocks, 1)[0]! }
  }
  return packing
}

/** Two the same, cut across the longest side, or the one it was when that does not halve. */
function inHalves(block: Block, low: number): Block[] {
  const longest = Math.max(...block)
  const half = block.map((side, index) => index === block.indexOf(longest) ? side / 2 : side) as Block
  return longest % 2 === 1 || longest <= low ? [block] : [half, half]
}

interface Cut { x: number, y: number, across: number, along: number }

/** Right up to whatever is in the way as often as not. Left to chance, nearly every plate would end in crumbs. */
function upTo(dice: Rng, most: number): number {
  return dice.next() * 100 < RULES.rightUpTo ? most : dice.int(1, most)
}

/** From the back left corner on, a piece at a time, each as big as the dice say and there is room for. */
function cutUp(dice: Rng, size: number): Cut[] | null {
  const rows = emptyRows(size)
  const cuts: Cut[] = []
  for (let square = 0; square < size * size; square++) {
    const [x, y] = [square % size, Math.floor(square / size)]
    if (rows[y]! & (1 << x))
      continue
    if (cuts.length === MOST_PIECES)
      return null
    let room = 0
    while (x + room < size && room < RULES.longestSide && !(rows[y]! & (1 << (x + room))))
      room += 1
    const [across, along] = [upTo(dice, room), upTo(dice, Math.min(RULES.longestSide, size - y))]
    // A single square is no fun to pick up, and most of a plate is nothing to work out.
    if (across * along === 1 || across * along > RULES.biggestPiece)
      return null
    markTaken(rows, { x, y, block: [across, along, 1] })
    cuts.push({ x, y, across, along })
  }
  return cuts.length >= FEWEST_PIECES ? cuts : null
}

/** A cut from one edge to the other. Either side of it could be turned over by itself, which is nearly always a second way. */
function hasAStraightCut(size: number, cuts: readonly Cut[]): boolean {
  const lines = Array.from({ length: size - 1 }, (_, index) => index + 1)
  return lines.some(line => cuts.every(({ x, across }) => x >= line || x + across <= line) || cuts.every(({ y, along }) => y >= line || y + along <= line))
}

function handedOver(dice: Rng, block: Block): Block {
  const ways = waysRound(block)
  const standing = ways.filter(([, , up]) => up > block[2])
  return dice.next() * 100 < RULES.handedOverTurned && standing.length > 0 ? dice.pick(standing) : dice.pick(ways.filter(([, , up]) => up === block[2]))
}
