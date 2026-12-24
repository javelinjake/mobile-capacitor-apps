import type { BeachPlan, Round, Scoop } from './types'
import { ACROSS, DOWN, SAND, SEA, SQUARE } from './numbers'

const SQUARES = ACROSS * DOWN
const SEA_BED = -1.2
/** Sand this close to a castle is left alone, so a wall never props it up. */
const ROOM_ROUND_CASTLE = 4

/** The middle of a square, in units. */
export const acrossAt = (square: number) => (square % ACROSS) * SQUARE + 5
export const downAt = (square: number) => Math.floor(square / ACROSS) * SQUARE + 5

export function isInside({ x, y, r }: Round, across: number, down: number, extra = 0): boolean {
  const dx = across - x
  const dy = down - y
  const reach = r + extra
  return dx * dx + dy * dy < reach * reach
}

/** A square each for the sea bed, the slope, and whatever rises and dips the beach has. */
function shapeGround(beach: BeachPlan): Float64Array {
  const ground = new Float64Array(SQUARES)
  for (let square = 0; square < SQUARES; square++) {
    const row = Math.floor(square / ACROSS)
    let height = row < SEA ? SEA_BED : (row - SEA) * beach.slope
    for (const lump of beach.lumps ?? []) {
      const dx = acrossAt(square) - lump.x
      const dy = downAt(square) - lump.y
      const near = 1 - (dx * dx + dy * dy) / (lump.r * lump.r)
      if (near > 0)
        height += lump.h * near * near
    }
    ground[square] = height
  }
  return ground
}

function placeRocks(beach: BeachPlan): Uint8Array {
  const rock = new Uint8Array(SQUARES)
  for (const stone of beach.rocks ?? []) {
    for (let square = 0; square < SQUARES; square++) {
      if (isInside(stone, acrossAt(square), downAt(square)))
        rock[square] = 1
    }
  }
  return rock
}

/** How near the middle of a scoop a place is: 1 on its line, 0 at its edge, less beyond. */
function nearness(scoop: Scoop, across: number, down: number): number {
  const alongX = scoop.x2 - scoop.x1
  const alongY = scoop.y2 - scoop.y1
  const length = alongX * alongX + alongY * alongY
  const part = length ? Math.min(1, Math.max(0, ((across - scoop.x1) * alongX + (down - scoop.y1) * alongY) / length)) : 0
  const dx = across - scoop.x1 - alongX * part
  const dy = down - scoop.y1 - alongY * part
  return 1 - (dx * dx + dy * dy) / (SAND.reach * SAND.reach * 1.5)
}

/** Turns scoops into walls and channels, in the order they were made: the last one over a square has the say. */
export function shapeSand(beach: BeachPlan, scoops: readonly Scoop[]) {
  const ground = shapeGround(beach)
  const rock = placeRocks(beach)
  const sand = new Float64Array(SQUARES)
  const castles = beach.otherCastle ? [beach.castle, beach.otherCastle] : [beach.castle]
  for (const scoop of scoops) {
    for (let square = SEA * ACROSS; square < SQUARES; square++) {
      const across = acrossAt(square)
      const down = downAt(square)
      const near = nearness(scoop, across, down)
      if (near <= 0 || rock[square] || castles.some(castle => isInside(castle, across, down, ROOM_ROUND_CASTLE)))
        continue
      const soft = Math.min(1, near * 1.7)
      sand[square] = scoop.dig ? Math.min(sand[square]!, -SAND.channelDepth * soft) : Math.max(sand[square]!, SAND.wallHeight * soft)
    }
  }
  return { ground, rock, sand }
}
