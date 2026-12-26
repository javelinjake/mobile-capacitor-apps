import type { Board, Clock, Cog, Peg } from '@ld/little-fixing-core'
import { inTheWay, rightWay } from '@ld/little-fixing-core'
import { wordsWide } from '@/world/art/kit/letters'

/** Where everything goes on the mat when you put gears together: the board with its pegs, and the tray under it or beside it. */

export interface Spot { x: number, y: number }
export interface Place extends Spot { width: number, height: number }
/** `way` is which way round it ought to go, for the one that ought to. */
export interface Sign extends Place { words: string, way: Clock | null }

export interface GearsPlan {
  width: number
  height: number
  /** Art pixels to one square of the grid, and where the peg at nothing across and nothing down would be. */
  unit: number
  origin: Spot
  /** The plate it is all on. */
  plate: Place
  tray: Place
  /** Where each gear lives in the tray, in the order of `board.tray`, and pixels to one square there. */
  slots: Place[]
  small: number
  /** What the first gear is, and what the last one is. */
  signs: readonly [Sign, Sign]
}

const MARGIN = 4
const GAP = 4
/** Pixels of plate past the furthest a gear can reach. */
const EDGE = 4
/** A sign with a word on it. */
const SIGN_HEIGHT = 9
const LARGEST = 20
const SMALLEST = 4
/** A thumb wants this much of the tray, in art pixels, whatever is in it. */
const SLOT = 22

interface Bounds { left: number, right: number, top: number, bottom: number }

/** The biggest gear in the tray that would ever go on this peg. */
const reachAt = (board: Board, { across, down }: Peg) => Math.max(0.5, ...board.tray.filter(size => !inTheWay({ board, on: [] }, { across, down, size })))

/** As far as any gear can get, whichever goes where. */
function boundsOf(board: Board): Bounds {
  const cogs: Cog[] = [board.turns, board.must, ...board.pegs.map(({ across, down }) => ({ across, down, size: reachAt(board, { across, down }) }))]
  return {
    left: Math.min(...cogs.map(({ across, size }) => across - size)),
    right: Math.max(...cogs.map(({ across, size }) => across + size)),
    top: Math.min(...cogs.map(({ down, size }) => down - size)),
    bottom: Math.max(...cogs.map(({ down, size }) => down + size)),
  }
}

/** What is written on the board beside a gear: "the motor" is just MOTOR. */
const signFor = (thing: string) => thing.replace(/^the /, '').toUpperCase()

/** Over a gear that is in the top half of the board, and under one that is not, where nothing else goes. */
const isSignAbove = ({ down }: Cog) => down <= 3

export function planGears(width: number, height: number, board: Board): GearsPlan {
  const bounds = boundsOf(board)
  const [first, last] = [board.turns, board.must]
  // A sign wants room past the end of the board only when its own gear is what is on the end.
  const needs = (unit: number, isTop: boolean) => Math.max(0, ...[first, last].filter(gear => isSignAbove(gear) === isTop).map(({ down, size }) => (isTop ? bounds.top - (down - size) : down + size - bounds.bottom) * unit + SIGN_HEIGHT + 2))
  for (let unit = LARGEST; unit >= SMALLEST; unit--) {
    const [above, below] = [Math.ceil(needs(unit, true)), Math.ceil(needs(unit, false))]
    const plate = {
      width: Math.ceil((bounds.right - bounds.left) * unit) + EDGE * 2,
      height: Math.ceil((bounds.bottom - bounds.top) * unit) + EDGE * 2 + above + below,
    }
    for (const isBeside of [false, true]) {
      const tray = trayFor(board, unit, isBeside)
      const across = isBeside ? plate.width + GAP + tray.width : Math.max(plate.width, tray.width)
      const down = isBeside ? Math.max(plate.height, tray.height) : plate.height + GAP + tray.height
      if ((across + MARGIN * 2 > width || down + MARGIN * 2 > height) && !(unit === SMALLEST && isBeside))
        continue
      const middle = (room: number, wants: number) => Math.max(0, Math.floor((room - wants) / 2))
      const [left, top] = [middle(width, across), middle(height, down)]
      const plateAt = isBeside ? { x: left, y: middle(height, plate.height) } : { x: middle(width, plate.width), y: top }
      const trayAt = isBeside ? { x: left + plate.width + GAP, y: middle(height, tray.height) } : { x: middle(width, tray.width), y: top + plate.height + GAP }
      const origin = { x: plateAt.x + EDGE - Math.round(bounds.left * unit), y: plateAt.y + EDGE + above - Math.round(bounds.top * unit) }
      return {
        width,
        height,
        unit,
        origin,
        plate: { ...plate, ...plateAt },
        tray: { ...tray, ...trayAt },
        slots: tray.slots.map(slot => ({ ...slot, x: slot.x + trayAt.x, y: slot.y + trayAt.y })),
        small: tray.small,
        signs: [signAt(first, board.handle, null), signAt(last, board.thing, rightWay(board))],
      }

      function signAt(gear: Cog, thing: string, way: Clock | null): Sign {
        const words = signFor(thing)
        const wide = wordsWide(words) + 6 + (way ? 10 : 0)
        const x = Math.round(origin.x + gear.across * unit - wide / 2)
        const reach = (gear.size + 0.2) * unit + 1
        const y = Math.round(origin.y + gear.down * unit + (isSignAbove(gear) ? -reach - SIGN_HEIGHT : reach))
        return { words, way, x: Math.max(plateAt.x + 2, Math.min(plateAt.x + plate.width - wide - 2, x)), y, width: wide, height: SIGN_HEIGHT }
      }
    }
  }
  throw new Error('There is always a last one')
}

/** One place for each gear, and smaller than on the board when there is not room for them as they are. */
function trayFor(board: Board, unit: number, isBeside: boolean): { width: number, height: number, slots: Place[], small: number } {
  const small = Math.max(3, Math.min(6, Math.floor(unit * 0.45)))
  const across = Math.max(SLOT, Math.max(...board.tray) * 2 * small + 8)
  const slots: Place[] = []
  let along = 3
  for (const size of board.tray) {
    const long = Math.max(SLOT, size * 2 * small + 8)
    slots.push(isBeside ? { x: 3, y: along, width: across, height: long } : { x: along, y: 3, width: long, height: across })
    along += long + 2
  }
  return isBeside
    ? { width: across + 6, height: along + 1, slots, small }
    : { width: along + 1, height: across + 6, slots, small }
}

/** Where a peg is on the mat. */
export const spotOf = ({ unit, origin }: GearsPlan, { across, down }: Peg): Spot => ({ x: origin.x + across * unit, y: origin.y + down * unit })
export const middleOf = ({ x, y, width, height }: Place): Spot => ({ x: x + width / 2, y: y + height / 2 })
const isIn = ({ x, y, width, height }: Place, at: Spot) => at.x >= x && at.x < x + width && at.y >= y && at.y < y + height
const farFrom = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y)

/** What a finger is on. A peg reaches out as far as its gear does, and at least as far as a thumb does. */
export type Under = { kind: 'slot', index: number } | { kind: 'peg', peg: Peg } | null

export function under(plan: GearsPlan, board: Board, on: readonly Cog[], at: Spot): Under {
  const index = plan.slots.findIndex(slot => isIn(slot, at))
  if (index >= 0)
    return { kind: 'slot', index }
  const gear = on.find(one => farFrom(spotOf(plan, one), at) <= one.size * plan.unit)
  const peg = gear ? { across: gear.across, down: gear.down } : nearestPeg(plan, board, at)
  return peg && { kind: 'peg', peg }
}

/** The peg that a gear would drop onto from here. */
export function nearestPeg(plan: GearsPlan, board: Board, at: Spot): Peg | null {
  const near = Math.max(SLOT / 2, plan.unit * 1.2)
  const [nearest] = board.pegs.map(peg => ({ peg, far: farFrom(spotOf(plan, peg), at) })).filter(({ far }) => far <= near).sort((one, other) => one.far - other.far)
  return nearest?.peg ?? null
}

/** Which places in the tray still have their gear in them. The first ones of a size are the last to go. */
export function fullSlots(tray: readonly number[], left: readonly number[]): boolean[] {
  return tray.map((size, index) => tray.slice(0, index).filter(other => other === size).length < left.filter(other => other === size).length)
}
