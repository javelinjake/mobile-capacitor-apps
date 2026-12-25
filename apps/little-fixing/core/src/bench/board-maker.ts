import type { Rng } from '@ld/utils/random/rng'
import type { Board, Cog, Peg } from './boards'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { boards, PEGS_ACROSS, PEGS_DOWN } from './boards'
import { isAt, isSameCog, mesh, roomBetween } from './gears'
import numbers from './three-skills.json'

/** Solves a board of pegs, and makes new ones: always one right answer, and always a way to have it go backwards. */

type Laid = Pick<Board, 'turns' | 'must' | 'pegs' | 'tray'>
/** A row of gears from the one that turns to the one that ought to, each touching only the next. */
type Row = Cog[]

export interface Solved {
  /** Every row that turns it the right way. Whatever else is on the pegs, one of these is what does it. */
  right: Row[]
  backwards: Row[]
}

/** Every row of gears that joins the two, up to a length. Each touches only the ones beside it, so none has a gear to spare. */
function rows({ turns, must, pegs, tray }: Laid, longest: number): Row[] {
  const found: Row[] = []
  const add = (row: Row, left: number[]) => {
    const last = row.at(-1) ?? turns
    const before = row.length === 0 ? [] : [turns, ...row.slice(0, -1)]
    for (const size of new Set(left)) {
      for (const peg of pegs) {
        const gear = { across: peg.across, down: peg.down, size }
        if (!mesh(last, gear) || before.some(other => roomBetween(other, gear) <= 0) || roomBetween(must, gear) < 0)
          continue
        if (mesh(gear, must))
          found.push([...row, gear])
        else if (row.length + 1 < longest)
          add([...row, gear], without(left, size))
      }
    }
  }
  add([], tray)
  return found
}

function without(sizes: readonly number[], size: number): number[] {
  const index = sizes.indexOf(size)
  return sizes.filter((_, position) => position !== index)
}

/** Each gear turns the next one the other way, so an odd number between the two turns the last the same way as the first. */
const turnsIt = (row: Row): Board['way'] => row.length % 2 === 1 ? 'same' : 'other'

export function solve(board: Laid & Pick<Board, 'way'>): Solved {
  const all = rows(board, board.tray.length)
  return { right: all.filter(row => turnsIt(row) === board.way), backwards: all.filter(row => turnsIt(row) !== board.way) }
}

const SIZES = [1, 2, 3]
const EVERY_PEG: Peg[] = Array.from({ length: PEGS_ACROSS * PEGS_DOWN }, (_, index) => ({ across: 1 + index % PEGS_ACROSS, down: 1 + Math.floor(index / PEGS_ACROSS) }))
const RULES = numbers.newBoards
const LONGEST = Math.max(...Object.keys(RULES.gearsToUse).map(Number))
/** One in twelve comes out, and the unluckiest of twenty thousand seeds took 102. So this is never reached: it is here so that nothing can go round for ever. */
const TRIES = 500

/** The same board for the same seed, on every phone. */
export function makeBoard(seed: number): Board {
  const dice = createRng(hashSeed(seed, 'board'))
  for (let tries = 0; tries < TRIES; tries++) {
    const board = tryOne(dice)
    if (board)
      return { ...board, id: `made-${seed}`, handle: 'the handle', thing: 'the last gear' }
  }
  return dice.pick(Object.values(boards))
}

type Made = Omit<Board, 'id' | 'handle' | 'thing'>

/** Two gears that nothing joins yet, a row that joins them the right way, and one that does it backwards. */
function tryOne(dice: Rng): Made | null {
  // Never a big one to start with. It would leave too little room for the rest.
  const [turns, must] = [anywhere(dice, SIZES.slice(0, -1)), anywhere(dice, SIZES)]
  if (roomBetween(turns, must) <= 0)
    return null
  const pegs = EVERY_PEG.filter(peg => hasRoom(peg, turns, must))
  const wanted = Number(Object.keys(RULES.gearsToUse)[dice.weighted(Object.values(RULES.gearsToUse))])
  const all = rows({ turns, must, pegs, tray: SIZES.flatMap(size => Array.from<number>({ length: LONGEST }).fill(size)) }, LONGEST)
  const answers = all.filter(({ length }) => length === wanted)
  const wrong = all.filter(({ length }) => length % 2 !== wanted % 2)
  if (answers.length === 0 || wrong.length === 0)
    return null
  const answer = dice.pick(answers)
  const board = laidOut({ turns, must, way: turnsIt(answer), answer }, dice.pick(wrong))
  return hasOneAnswer(board) ? withMore(dice, board, pegs) : null
}

function anywhere(dice: Rng, sizes: readonly number[]): Cog {
  return { ...dice.pick(EVERY_PEG), size: dice.pick(sizes) }
}

/** The smallest gear would go on it. A peg nothing fits is no choice at all. */
function hasRoom(peg: Peg, ...taken: Cog[]): boolean {
  return taken.every(gear => roomBetween(gear, { ...peg, size: Math.min(...SIZES) }) >= 0)
}

/** Just the pegs and the sizes that the two rows need between them. */
function laidOut(board: Omit<Made, 'pegs' | 'tray'>, backwards: Row): Made {
  const { answer } = board
  const pegs = [...answer, ...backwards.filter(gear => !answer.some(other => isAt(other, gear)))].map(({ across, down }) => ({ across, down }))
  const count = (row: Row, size: number) => row.filter(gear => gear.size === size).length
  const tray = SIZES.flatMap(size => Array.from<number>({ length: Math.max(count(answer, size), count(backwards, size)) }).fill(size))
  return { ...board, pegs, tray }
}

/** One right answer and no other, long or short, and one or more that turn it backwards. */
export function hasOneAnswer(board: Laid & Pick<Board, 'way' | 'answer'>): boolean {
  const { right, backwards } = solve(board)
  return right.length === 1 && isSameRow(right[0]!, board.answer) && backwards.length > 0
}

export function isSameRow(one: Row, other: Row): boolean {
  return one.length === other.length && one.every((gear, index) => isSameCog(gear, other[index]!))
}

/** Pegs and gears that are not in the answer, one at a time, as long as there is still only one. */
function withMore(dice: Rng, small: Made, everywhere: Peg[]): Made | null {
  const { fewestPegs, mostPegs, fewestInTheTray, mostInTheTray } = RULES
  if (small.pegs.length > mostPegs || small.tray.length > mostInTheTray)
    return null
  const [pegs, sizes] = [dice.int(Math.max(fewestPegs, small.pegs.length), mostPegs), dice.int(Math.max(fewestInTheTray, small.tray.length), mostInTheTray)]
  let board = small
  for (const size of dice.shuffle([...SIZES, ...SIZES])) {
    const more = { ...board, tray: [...board.tray, size].sort((one, other) => one - other) }
    board = board.tray.length < sizes && hasOneAnswer(more) ? more : board
  }
  for (const peg of dice.shuffle(everywhere.filter(one => !small.pegs.some(other => isAt(one, other))))) {
    const more = { ...board, pegs: [...board.pegs, peg] }
    board = board.pegs.length < pegs && hasOneAnswer(more) ? more : board
  }
  const inOrder = [...board.pegs].sort((one, other) => one.across - other.across || one.down - other.down)
  return board.pegs.length >= fewestPegs && board.tray.length >= fewestInTheTray ? { ...board, pegs: inOrder } : null
}
