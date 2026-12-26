import type { Over } from '@ld/little-fixing-core'
import type { Case } from '@/world/art/pier/case-close'
import { CLAW } from '@ld/little-fixing-core'
import { CLAW_TALL } from '@/world/art/pier/case-close'

/** Where everything goes in the picture of the case, on any phone. */

export interface CasePlan extends Case {
  /** One step along, and one step back. */
  cell: number
  row: number
  /** The top of the beam when the claw is over the front, and how much string there is under it. */
  beam: number
  string: number
}

/** How big a floor position is. It can be between two while the claw is on its way. */
export type Spot = Over

const SIDE = 7

export function planCase(width: number, height: number): CasePlan {
  const cell = Math.min(17, Math.floor((width - SIDE * 2 - 6) / CLAW.across))
  const across = Math.min(width - SIDE * 2, cell * CLAW.across + 14)
  const left = Math.floor((width - across) / 2)
  const top = Math.max(6, Math.min(30, Math.round((height - 90) * 0.24)))
  const drawer = Math.max(6, Math.min(24, Math.round((height - 80) * 0.2)))
  const floorFront = height - drawer - 1
  const row = Math.max(9, Math.min(22, Math.round((floorFront - top) * 0.125)))
  const front = floorFront - 7
  const beam = top + 4 + row * (CLAW.back - 1)
  const spare = front - beam - CLAW_TALL
  const plan = { width, height, left, right: left + across, top, floorBack: front - row * (CLAW.back - 1) - 8, floorFront, lean: 7, cell, row, beam, string: Math.max(6, Math.round(spare * 0.2)) }
  const { x } = onTheFloor(plan, { across: 0, back: 0 })
  return { ...plan, chute: { x: x - 9, y: front - 9, wide: 19, deep: floorFront - front + 9 } }
}

type Floor = Pick<CasePlan, 'left' | 'right' | 'floorFront' | 'cell' | 'row'>

/** Where a spot on the floor is in the picture: the middle of it, along and down. */
export function onTheFloor({ left, right, floorFront, cell, row }: Floor, { across, back }: Spot) {
  const middle = (left + right) / 2
  const narrower = 1 - back * 0.045
  return { x: Math.round(middle + (across - (CLAW.across - 1) / 2) * cell * narrower), y: Math.round(floorFront - 7 - back * row) }
}

/** How far a thing hangs out of the bottom of the fingers. Any less, and the claw hides what it has got. */
const HANGS_OUT = 7

/** Where the feet of a thing are while the claw has hold of it, with the tips of the fingers here. The fingers come up a little way before it does. */
export function heldAt(plan: CasePlan, { back }: Pick<Spot, 'back'>, tips: number): number {
  return Math.min(onTheFloor(plan, { across: 0, back }).y, tips + HANGS_OUT)
}

/** The spot under a point in the picture, as if that were what somebody had put a thumb on. */
export function spotUnder(plan: CasePlan, x: number, y: number): Spot {
  const middle = (plan.left + plan.right) / 2
  const inside = (spot: number, squares: number) => Math.max(0, Math.min(squares - 1, Math.round(spot)))
  // Things stand up from the floor, so a thumb on the middle of one is a little higher than its spot.
  const back = inside((plan.floorFront - 7 - (y + 5)) / plan.row, CLAW.back)
  return { across: inside((x - middle) / (plan.cell * (1 - back * 0.045)) + (CLAW.across - 1) / 2, CLAW.across), back }
}

/** The beam, and the top of the claw with this much string let out: 0 is wound up, and 1 is on the floor. */
export function hangsAt(plan: CasePlan, back: number, depth: number) {
  const beam = Math.round(plan.beam - back * plan.row)
  const up = beam + 4 + plan.string
  const down = onTheFloor(plan, { across: 0, back }).y - CLAW_TALL + 2
  return { beam, top: Math.round(up + (Math.max(up, down) - up) * depth) }
}
