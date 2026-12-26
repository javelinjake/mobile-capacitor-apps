import type { Tub } from '@/world/art/pier/pond-close'

/** Where everything goes in the picture of the pond, on any phone. */

export interface PondPlan extends Tub {
  /** How far the ducks go from the middle of the water, along and down. */
  across: number
  down: number
  /** Where the bottom of the hook is when it shows you what it has got, and the top of the card under that. */
  show: number
  card: number
}

/** From the bottom of the hook to the card, with a duck hanging in between. */
const DUCK_HANGS = 19
const CARD = 38

export function planPond(width: number, height: number): PondPlan {
  const x = Math.floor(width / 2)
  const wide = Math.min(x - 4, 100)
  const deep = Math.max(20, Math.min(Math.round((height - 62) * 0.36), Math.round(wide * 0.52)))
  const skirt = Math.max(8, Math.min(24, Math.round(height * 0.12)))
  // Low down, with the tent over it, and never so low on a tall phone that there is only tent.
  const y = Math.min(height - deep - skirt - 5, Math.round(height * 0.68))
  const show = Math.max(12, Math.round((height - DUCK_HANGS - CARD) * 0.42))
  return { width, height, x, y, wide, deep, skirt, across: wide - 15, down: deep - 9, show, card: show + DUCK_HANGS }
}

/** Where a duck is on the water. `far` is its share of once round from the hook, which is at the front, in the middle. */
export function onTheWater({ x, y, across, down }: PondPlan, far: number) {
  const angle = far * Math.PI * 2
  return { x: x + Math.sin(angle) * across, y: y + Math.cos(angle) * down, isGoingRight: Math.cos(angle) > 0 }
}
