import type { Board, Cog, Peg, Turning } from '@ld/little-fixing-core'
import type { Sheet } from './cut'
import type { GearsPlan, Spot } from './plan'
import type { Brush } from '@/world/art/paint'
import { rightWay } from '@ld/little-fixing-core'
import { BED, BRASS, MAT_SHADOW } from '@/world/art/mat/paints'
import { TRAY } from '@/world/art/mat/skill-paints'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '@/world/art/paint'
import { cut, newSheet, PAINTS } from './cut'
import { hasReached, shakeAt, travelAt } from './motion'
import { paintDashes, paintFrame, paintRoundArrow, paintSign, paintSpark, paintStuck } from './paint-marks'
import { middleOf, spotOf } from './plan'
import { allOf, anglesOf, joinedUp, TEETH, touches } from './train'

/** The board, the tray, and every gear on them. */

export interface GearsLook {
  on: readonly Cog[]
  /** Which places in the tray have their gear in them. */
  full: readonly boolean[]
  /** The one in your hand: its place in the tray, its size, and where it is once it is off the tray. */
  held: { slot: number, size: number, at: Spot | null } | null
  /** Where the one in your hand would go if you let go, and what is in the way of that. */
  over: { peg: Peg, inTheWay: Cog | null } | null
  /** Pegs to point at, with the size that goes there when it is told, and places in the tray. */
  litPegs: readonly (Peg & { size?: number })[]
  litSlot: number | null
  /** The one that the last gear bumped into, until you do something else. */
  bumped: Cog | null
  turned: Turning | null
  /** Milliseconds since it was turned. */
  ms: number
  /** Nothing moves by itself, so what you see is how it ends. */
  isCalm: boolean
}

/** Pixels from tooth to tooth in the tray, where a gear is only there to be picked up. */
const TRAY_TOOTH = 5
/** How far a gear is off the tray while it is in your hand. */
const LIFT = 3

export function createGearsPainter(plan: GearsPlan, board: Board) {
  const { width, height, unit, slots, small, signs } = plan
  const under = picture(width, height, brush => paintUnder(brush, plan, board))
  const [sheet, hand] = [newSheet(width, height), newSheet(width, height)]
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const onLayer = layer.getContext('2d')
  const image = onLayer?.createImageData(width, height) ?? null

  function lay(brush: Brush, from: Sheet) {
    if (!onLayer || !image)
      return
    new Uint32Array(image.data.buffer).set(from.pixels)
    onLayer.putImageData(image, 0, 0)
    brush.drawImage(layer, 0, 0)
  }

  return function paint(brush: Brush, { on, full, held, over, litPegs, litSlot, bumped, turned, ms, isCalm }: GearsLook) {
    const all = allOf(board, on)
    const joined = joinedUp(board, on)
    const angles = anglesOf(board, on, turned && !isCalm ? travelAt(ms, turned) : 0)
    const shake = turned && !isCalm ? shakeAt(ms, turned) : 0
    const isTheirs = (gear: Cog) => gear === board.turns || gear === board.must

    brush.clearRect(0, 0, width, height)
    brush.drawImage(under, 0, 0)
    sheet.pixels.fill(0)
    const gears = all.map((gear) => {
      const { x, y } = spotOf(plan, gear)
      const paint = isTheirs(gear) ? joined.has(gear) ? PAINTS.theirs : PAINTS.theirsIdle : joined.has(gear) ? PAINTS.mine : PAINTS.mineIdle
      return { x: x + (gear === turned?.stuck ? shake : 0), y, size: gear.size, unit, angle: angles.get(gear)!, paint }
    })
    const inTray = slots.flatMap((slot, index) => {
      const isHeld = held?.slot === index
      if (!full[index] || (isHeld && held.at))
        return []
      const { x, y } = middleOf(slot)
      const size = board.tray[index]!
      const teeth = Math.min(size * TEETH, Math.max(6, Math.round(size * small * Math.PI * 2 / TRAY_TOOTH)))
      return [{ x, y: y - (isHeld ? LIFT : 0), size, unit: small, angle: 0.2, teeth, paint: PAINTS.mine }]
    })
    for (const gear of inTray)
      cut(sheet, gear)
    for (const gear of gears)
      cut(sheet, gear)
    for (const gear of [...gears, ...inTray])
      cut(sheet, { ...gear, x: gear.x + 2, y: gear.y + 3, isShadow: true })
    lay(brush, sheet)

    if (litSlot !== null)
      paintFrame(brush, slots[litSlot]!, YELLOW)
    if (held && !held.at)
      paintFrame(brush, slots[held.slot]!, CREAM)
    for (const { size, ...peg } of litPegs)
      paintDashes(brush, spotOf(plan, peg), (size ?? 0.5) * unit, YELLOW)
    for (const { across, down } of touches(board, on).filter(({ gears: [gear] }) => joined.has(gear)))
      paintSpark(brush, spotOf(plan, { across, down }))
    signs.forEach(sign => paintSign(brush, sign))
    paintArrows(brush, turned, turned && !isCalm ? ms : Number.POSITIVE_INFINITY)

    const inTheWay = over?.inTheWay ?? bumped
    if (inTheWay)
      paintDashes(brush, spotOf(plan, inTheWay), inTheWay.size * unit + 3, CORAL)
    if (held?.at) {
      if (over)
        paintDashes(brush, spotOf(plan, over.peg), held.size * unit, over.inTheWay ? CORAL : YELLOW)
      hand.pixels.fill(0)
      const gear = { x: held.at.x, y: held.at.y, size: held.size, unit, angle: 0.2, paint: PAINTS.mine }
      cut(hand, gear)
      cut(hand, { ...gear, x: gear.x + 4, y: gear.y + 7, isShadow: true })
      lay(brush, hand)
    }
  }

  /** The first gear shows which way it goes, and the last which way it ought to. Once you turn it, they all show what they do. */
  function paintArrows(brush: Brush, turned: Turning | null, ms: number) {
    const radius = (gear: Cog) => Math.max(4.5, gear.size * unit * (gear.size === 1 ? 0.5 : 0.56))
    if (!turned || turned.stuck) {
      paintRoundArrow(brush, spotOf(plan, board.turns), radius(board.turns), 'clockwise', YELLOW)
      paintRoundArrow(brush, spotOf(plan, board.must), radius(board.must), rightWay(board), CREAM)
      if (turned?.stuck)
        paintStuck(brush, spotOf(plan, turned.stuck))
      return
    }
    for (const { gear, way, after } of turned.going) {
      if (hasReached(ms, after))
        paintRoundArrow(brush, spotOf(plan, gear), radius(gear), way, gear === board.must && turned.goes === 'backwards' ? CORAL : YELLOW)
    }
    if (turned.goes === 'still')
      paintRoundArrow(brush, spotOf(plan, board.must), radius(board.must), rightWay(board), CREAM)
  }
}

/** Everything that never moves: the plate with its pegs, and the tray with a place for each gear. */
function paintUnder(brush: Brush, plan: GearsPlan, board: Board) {
  const { plate, tray, slots, small } = plan
  for (const { x, y, width, height } of [plate, tray])
    box(brush, MAT_SHADOW, x + 2, y + 3, width, height)
  outlined(brush, BED.face, plate.x, plate.y, plate.width, plate.height)
  box(brush, BED.lit, plate.x + 1, plate.y + 1, plate.width - 2, 2)
  box(brush, BED.shade, plate.x + 1, plate.y + plate.height - 3, plate.width - 2, 2)
  // A screw in each corner.
  for (const x of [plate.x + 3, plate.x + plate.width - 6]) {
    for (const y of [plate.y + 4, plate.y + plate.height - 7]) {
      box(brush, BED.edge, x, y, 3, 3)
      box(brush, BED.shade, x, y + 1, 3, 1)
    }
  }
  for (const peg of [...board.pegs, board.turns, board.must]) {
    const { x, y } = spotOf(plan, peg)
    paintPeg(brush, Math.round(x), Math.round(y))
  }

  outlined(brush, CREAM, tray.x, tray.y, tray.width, tray.height)
  slots.forEach((slot, index) => {
    box(brush, TRAY.place, slot.x, slot.y, slot.width, slot.height)
    box(brush, TRAY.edge, slot.x, slot.y, slot.width, 1)
    // Where it lives, for when it is somewhere else.
    const { x, y } = middleOf(slot)
    const radius = board.tray[index]! * small
    for (let down = -radius; down <= radius; down++) {
      const wide = Math.floor(Math.sqrt(radius * radius - down * down))
      box(brush, TRAY.round, Math.round(x) - wide, Math.round(y) + down, wide * 2 + 1, 1)
    }
  })
}

function paintPeg(brush: Brush, x: number, y: number) {
  box(brush, BED.shade, x - 2, y + 3, 7, 3)
  box(brush, PLUM, x - 3, y - 2, 7, 5)
  box(brush, PLUM, x - 2, y - 3, 5, 7)
  box(brush, BRASS.face, x - 2, y - 2, 5, 5)
  box(brush, BRASS.lit, x - 2, y - 2, 3, 2)
  box(brush, BRASS.shade, x, y + 2, 3, 1)
}
