import type { Block } from '../rules/types'
import type { Direction } from '../rules/walk'
import type { Laid } from './grid'
import { fitsAt } from './grid'
import { PLATE } from './numbers'

/**
 * Where a block in your hand would come down, and where the arrows would take one. It always comes down somewhere it fits,
 * and the page shows where before you let go.
 */

interface Square { x: number, y: number }

/** Every place on a plate that this block fits, the way round it is now. */
function placesFor(size: number, others: readonly Laid[], block: Block): Square[] {
  const squares = Array.from({ length: size * size }, (_, index) => ({ x: index % size, y: Math.floor(index / size) }))
  return squares.filter(at => fitsAt(size, others, { ...at, block }))
}

const isSame = (one: Square, other: Square | null) => one.x === other?.x && one.y === other.y

/** Its middle is over the plate, or only just past the edge of it, whether or not there is room. */
export function isOverPlate(size: number, [across, along]: Block, over: Square, overhang: number = PLATE.overhang): boolean {
  const isWithin = (middle: number) => middle >= -overhang && middle <= size + overhang
  return isWithin(over.x + across / 2) && isWithin(over.y + along / 2)
}

/** Held over the edge, it is as good as held just inside it. */
const within = (size: number, [across, along]: Block, { x, y }: Square): Square => ({ x: Math.min(Math.max(x, 0), size - across), y: Math.min(Math.max(y, 0), size - along) })

/**
 * The place nearest to where it is held, in squares and parts of a square. Null when that is off the plate, or when nowhere
 * near it has room. `before` is what this said last. It says so again until somewhere else is clearly nearer, so a finger
 * that rests between two squares does not make it flicker.
 */
export function landing(size: number, others: readonly Laid[], block: Block, over: Square, before: Square | null = null): Square | null {
  if (!isOverPlate(size, block, over, PLATE.overhang + (before ? PLATE.keeps : 0)))
    return null
  const held = within(size, block, over)
  const far = (at: Square) => Math.hypot(at.x - held.x, at.y - held.y) - (isSame(at, before) ? PLATE.keeps : 0)
  const [nearest] = placesFor(size, others, block).sort((one, other) => far(one) - far(other))
  return nearest && far(nearest) <= PLATE.reach ? nearest : null
}

/** The nearest room to where it was before it was turned. A long one at the front of the plate now hangs right off it, so it is brought in first. */
export const turnedTo = (size: number, others: readonly Laid[], block: Block, at: Square): Square | null => landing(size, others, block, within(size, block, at))

const WAY: Record<Direction, Square> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }

/**
 * One press of an arrow: the next place it fits that way, over the top of anything between. Straight on if there is one, or
 * else the nearest to that, so there is nowhere the arrows cannot get to. Null when there is nothing further that way.
 */
export function stepped(size: number, others: readonly Laid[], { x, y, block }: Laid, direction: Direction): Square | null {
  const way = WAY[direction]
  const further = (at: Square) => (at.x - x) * way.x + (at.y - y) * way.y
  const aside = (at: Square) => Math.abs((at.x - x) * way.y) + Math.abs((at.y - y) * way.x)
  const [next] = placesFor(size, others, block).filter(at => further(at) > 0).sort((one, other) => aside(one) - aside(other) || further(one) - further(other))
  return next ?? null
}
