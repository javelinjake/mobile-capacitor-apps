/**
 * Every board of pegs in the game, written the way the plan writes them: a gear is `across,down,size`, on a grid nine
 * across and five down, and its size is how many squares it is from the middle to the teeth. Each was made and solved by
 * `board-maker.ts`, and `check` solves them all again.
 */

export const PEGS_ACROSS = 9
export const PEGS_DOWN = 5

/** Counted from one, from the top left. */
export interface Peg { across: number, down: number }
/** A gear on a peg. `Gear` is already a name for what Pat and Dov sell you. */
export interface Cog extends Peg { size: number }

export interface Board {
  id: string
  /** What you turn: "the handle". */
  handle: string
  /** What ought to go round: "the airer". */
  thing: string
  turns: Cog
  must: Cog
  /** Which way it ought to go: the same as the one that turns, or the other. */
  way: 'same' | 'other'
  /** The free ones. */
  pegs: Peg[]
  /** Sizes, smallest first. */
  tray: number[]
  /** The one right answer, starting from the gear that turns. */
  answer: Cog[]
}

/** A line of the table below. */
interface Written {
  handle: string
  thing: string
  turns: string
  must: string
  way: Board['way']
  pegs: string
  tray: string
  answer: string
}

const numbers = (words: string) => words.split(',').map(Number)
function peg(words: string): Peg {
  const [across = 0, down = 0] = numbers(words)
  return { across, down }
}
function gear(words: string): Cog {
  const [, , size = 0] = numbers(words)
  return { ...peg(words), size }
}

const written: Record<string, Written> = {
  // The works.
  'belt-roller': { handle: 'the motor', thing: 'the roller', turns: '2,1,2', must: '7,1,1', way: 'other', pegs: '2,5 4,3 5,1 7,3 7,5', tray: '1 2 3 3', answer: '2,5,2 7,5,3' },
  'dome-wheel': { handle: 'the motor', thing: 'the wheel', turns: '2,5,2', must: '9,5,1', way: 'same', pegs: '1,3 2,1 5,3 5,5 7,1 7,5', tray: '1 1 2 3', answer: '2,1,2 7,1,3 7,5,1' },
  // Your house, and a side quest.
  'clothes-airer': { handle: 'the rope', thing: 'the airer', turns: '1,5,1', must: '6,1,2', way: 'other', pegs: '1,1 3,1 4,5 7,5 9,5', tray: '2 3 3 3', answer: '4,5,2 9,5,3' },
  'second-tune': { handle: 'the key', thing: 'the drum', turns: '1,2,2', must: '5,5,1', way: 'other', pegs: '1,5 3,5 5,2 7,5 8,2', tray: '1 1 2 2', answer: '1,5,1 3,5,1' },
  // Nether Creak.
  'sluice-handle': { handle: 'the handle', thing: 'the gate', turns: '1,1,2', must: '8,5,3', way: 'other', pegs: '1,5 4,5 5,1 5,3 9,2', tray: '1 2 2 3', answer: '1,5,2 4,5,1' },
  'butter-churn': { handle: 'the handle', thing: 'the paddle', turns: '1,5,2', must: '4,1,1', way: 'other', pegs: '1,1 3,2 5,5 6,3 8,1', tray: '1 2 3 3', answer: '5,5,2 8,1,3' },
  'ferry-winder': { handle: 'the handle', thing: 'the winder', turns: '1,2,1', must: '6,5,1', way: 'same', pegs: '4,2 4,5 6,1 6,3 8,2 8,5', tray: '1 1 2 2', answer: '4,2,2 8,2,2 8,5,1' },
  'loom': { handle: 'the pedal', thing: 'the loom', turns: '1,3,1', must: '7,5,1', way: 'same', pegs: '1,1 1,5 4,1 4,5 6,1 6,3', tray: '1 1 2 2', answer: '1,1,1 4,1,2 4,5,2' },
  'mill-wheel': { handle: 'the water', thing: 'the wheel', turns: '2,4,2', must: '9,4,1', way: 'other', pegs: '2,1 4,1 6,1 6,4 8,5 9,1', tray: '1 1 1 2 2', answer: '2,1,1 4,1,1 6,1,1 9,1,2' },
  // Great Wobbling.
  'ski-lift-gate': { handle: 'the pedal', thing: 'the gate', turns: '2,3,2', must: '8,5,2', way: 'same', pegs: '1,5 5,1 5,3 5,5 8,1 9,2', tray: '1 1 2 2', answer: '5,3,1 5,1,1 8,1,2' },
  'cable-car': { handle: 'the engine', thing: 'the cable', turns: '1,1,1', must: '9,3,1', way: 'other', pegs: '1,5 6,1 6,3 6,5 9,1 9,5', tray: '1 2 2 3 3', answer: '1,5,3 6,5,2 6,1,2 9,1,1' },
  // The Other Light.
  'shutter-handle': { handle: 'the handle', thing: 'the shutter', turns: '2,5,1', must: '9,2,1', way: 'same', pegs: '2,1 2,2 6,2 6,4 8,4 9,4', tray: '1 1 2 2 3', answer: '2,1,3 6,4,2 9,4,1' },
  // Letters from away.
  'cuckoo-gear': { handle: 'the weight', thing: 'the cuckoo', turns: '5,1,1', must: '9,5,3', way: 'other', pegs: '1,1 2,1 2,5 4,5 5,5 7,1', tray: '1 2 2 3', answer: '1,1,3 4,5,2' },
  'toffee-gear': { handle: 'the motor', thing: 'the arm', turns: '7,5,2', must: '6,1,1', way: 'same', pegs: '1,3 2,1 2,5 3,1 3,5 4,5', tray: '1 1 2 2 3', answer: '4,5,1 2,5,1 2,1,3' },
  'churn-gear': { handle: 'the crank', thing: 'the churn', turns: '6,5,2', must: '9,1,1', way: 'other', pegs: '1,1 2,1 2,5 5,1 6,1 7,1', tray: '1 1 2 2', answer: '2,5,2 2,1,2 5,1,1 7,1,1' },
  'curtain-gear': { handle: 'the winch', thing: 'the curtain', turns: '6,4,1', must: '1,1,3', way: 'same', pegs: '5,1 7,1 8,1 8,4 9,1 9,4', tray: '1 1 1 2', answer: '8,4,1 8,1,2 5,1,1' },
  // The lens gear, seventh piece.
  'lens-gear': { handle: 'the motor', thing: 'the lens', turns: '2,1,2', must: '9,5,1', way: 'same', pegs: '2,4 5,1 5,4 6,5 7,1 9,1', tray: '1 1 2 3', answer: '2,4,1 5,4,2 9,1,3' },
}

/** By name. */
export const boards: Record<string, Board> = Object.fromEntries(Object.entries(written).map(([id, { handle, thing, turns, must, way, pegs, tray, answer }]) => [id, {
  id,
  handle,
  thing,
  turns: gear(turns),
  must: gear(must),
  way,
  pegs: pegs.split(' ').map(peg),
  tray: tray.split(' ').map(Number),
  answer: answer.split(' ').map(gear),
}]))
