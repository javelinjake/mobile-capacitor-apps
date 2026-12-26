import type { Save } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { hoopla as numbers } from './numbers.json'

/**
 * Hoopla: five pegs with something on each, three rings, and a wind off the sea that takes a ring to one side, further the
 * further it goes. You choose how far left and how hard. Your hand sways, unless you lean in, and leaning in is allowed.
 */

export type PrizeId = 'teapot' | 'jam' | 'duck' | 'rock' | 'tin' | 'plant' | 'ball' | 'mug' | 'bear' | 'gnome'

export const GOES = numbers.goes
export const FOR_A_ROSETTE = numbers.forARosette
/** As far left as you can throw, and as far right. */
export const ACROSS = numbers.across
export const HARDEST = numbers.hardest
/** Seconds for your hand to go all the way round. */
export const swayEvery = numbers.sway.seconds

export interface Peg {
  prize: PrizeId
  /** From the middle, with the left below nought. */
  across: number
  /** How hard you have to throw to get to it. */
  along: number
}

export interface Hoopla {
  pegs: Peg[]
  /** Which way the wind takes a ring: -1 is to the left. */
  wind: -1 | 1
}

export interface Throw {
  left: number
  hard: number
}

/** Off where you meant it, in the same steps. */
export interface Sway {
  across: number
  along: number
}

export const STEADY: Sway = { across: 0, along: 0 }

/** Where a ring came down, the peg it went over, and otherwise how far that was from the nearest one. */
export interface Landed extends Sway {
  peg: number | null
  nearest: number
}

/** This year’s pegs, and which way it is blowing. */
export function hooplaFor(save: Pick<Save, 'seed' | 'day'>): Hoopla {
  const dice = bigDayDice(save, 'fete', 'hoopla')
  const prizes = dice.shuffle(numbers.prizes) as PrizeId[]
  const rows = [numbers.near, numbers.middle, numbers.far].flatMap(({ count, hard, across, apart }) => {
    const first = dice.int(-across, count > 1 ? across - apart : across)
    return Array.from({ length: count }, (_, index) => ({ along: hard, across: index === 0 ? first : dice.int(first + apart, across) }))
  })
  return { pegs: rows.map((row, index) => ({ ...row, prize: prizes[index]! })), wind: dice.int(0, 1) === 0 ? -1 : 1 }
}

/** How many steps the wind takes a ring on the way there. */
export const carried = (hard: number): number => numbers.carries[hard >= numbers.carriesFrom ? 1 : 0]!

/** One more step left, right, harder or softer. The very same throw at either end. */
export function aimed(aim: Throw, { left = 0, hard = 0 }: Partial<Throw>): Throw {
  const next = { left: clamp(aim.left + left, -ACROSS, ACROSS), hard: clamp(aim.hard + hard, 1, HARDEST) }
  return next.left === aim.left && next.hard === aim.hard ? aim : next
}

const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value))

/** Where your hand has wandered to after so many seconds: round and round in a figure of eight, and never far. */
export function swayAt(seconds: number): Sway {
  const turn = 2 * Math.PI * seconds / numbers.sway.seconds
  return { across: numbers.sway.across * Math.sin(turn), along: numbers.sway.along * Math.sin(2 * turn) }
}

/** Off it goes. A peg that has been won has gone home with you, so it is not there to go over again. */
export function throwRing({ pegs, wind }: Hoopla, { left, hard }: Throw, sway: Sway, won: readonly number[]): Landed {
  const [across, along] = [left + sway.across + wind * carried(hard), hard + sway.along]
  const standing = pegs.map((peg, index) => ({ index, x: peg.across - across, y: peg.along - along })).filter(({ index }) => !won.includes(index))
  const nearest = standing.reduce((best, one) => Math.hypot(one.x, one.y) < Math.hypot(best.x, best.y) ? one : best)
  const isOver = Math.abs(nearest.x) <= numbers.goesOver.across && Math.abs(nearest.y) <= numbers.goesOver.along
  return { across, along, peg: isOver ? nearest.index : null, nearest: nearest.index }
}

/** What went wrong, from the nearest peg: somebody who knows can put it right with the next one. */
export function missedBy({ pegs }: Hoopla, { across, along, nearest }: Landed): 'left' | 'right' | 'short' | 'long' {
  const { across: x, along: y } = pegs[nearest]!
  const [side, reach] = [(across - x) / numbers.goesOver.across, (along - y) / numbers.goesOver.along]
  if (Math.abs(side) >= Math.abs(reach))
    return side < 0 ? 'left' : 'right'
  return reach < 0 ? 'short' : 'long'
}

/** The throw that goes over a peg, once you have allowed for the wind. */
export const throwFor = ({ pegs, wind }: Hoopla, peg: number): Throw => ({ left: pegs[peg]!.across - wind * carried(pegs[peg]!.along), hard: pegs[peg]!.along })
