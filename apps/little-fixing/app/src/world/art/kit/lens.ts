import type { Brush } from '../paint'
import { box, outlined, picture, PLUM, shade } from '../paint'
import { tones } from './colours'
import { oval, roundThing } from './shapes'

/** The lens at the top of the lighthouse, and the gear that turns it, in eight pieces. */

/** One of the eight pieces of the lens gear, 28 by 16, as two people carry it. A sprite. */
export function paintGearPiece() {
  return picture(28, 16, (brush) => {
    for (let across = 0; across < 28; across++) {
      const rise = Math.round(6 - 6 * Math.cos((across - 13.5) / 28 * Math.PI) ** 0.8)
      const isTooth = across % 6 < 3
      box(brush, PLUM, across, rise + (isTooth ? 0 : 2), 1, isTooth ? 11 : 9)
      if (across === 0 || across === 27)
        continue
      box(brush, '#FFE08A', across, rise + (isTooth ? 1 : 3), 1, 2)
      box(brush, '#F2B53A', across, rise + 3, 1, 4)
      box(brush, '#C98622', across, rise + 7, 1, 3)
    }
  })
}

/** The great lens at the top, 72 by 92, on the ring its gear turns. `pieces` of the gear are in place, 0 to 8. */
export function paintLens({ pieces = 8, frame = 0 }: { pieces?: number, frame?: number } = {}) {
  return picture(72, 92, (brush) => {
    const brass = tones('brass')
    const iron = tones('iron')
    shade(brush, 8, 86, 56, 6)
    outlined(brush, iron.main, 22, 72, 28, 18)
    box(brush, iron.light, 23, 73, 26, 1)
    box(brush, iron.shade, 23, 86, 26, 3)
    // The gear: a ring seen from the side, in eight pieces.
    outlined(brush, iron.shade, 4, 64, 64, 9)
    for (let piece = 0; piece < pieces; piece++) {
      const x = 5 + Math.round(piece * 62 / 8)
      box(brush, '#F2B53A', x, 65, 7, 7)
      box(brush, '#FFE08A', x, 65, 7, 1)
      for (let tooth = 0; tooth < 7; tooth += 4)
        box(brush, '#C98622', x + (tooth + frame * 2) % 7, 68, 2, 4)
    }
    // The glass, in rings, in a brass cage.
    roundThing(brush, brass.main, 10, 0, 52, 66)
    oval(brush, '#6FA9C9', 13, 3, 46, 60)
    for (const [inset, colour] of [[2, '#9FD3E6'], [6, '#6FA9C9'], [8, '#BFE6F7'], [12, '#7FBAD6'], [14, '#D3EEF6'], [18, '#9FD3E6']] as const)
      oval(brush, colour, 13 + inset, 3 + Math.round(inset * 1.3), 46 - inset * 2, 60 - Math.round(inset * 2.6))
    for (const bar of [23, 35, 47])
      box(brush, brass.shade, bar, 4, 2, 59)
    box(brush, brass.main, 12, 32, 48, 2)
    for (let glint = 0; glint < 10; glint++)
      box(brush, '#FFFFFF', 30 - glint, 10 + glint, 2, 1)
  })
}

/** The lens with the lamp lit behind it, for `paintLit`, at the same place. */
export function lensLit(brush: Brush, x: number, y: number) {
  oval(brush, '#FFE9A8', x + 15, y + 6, 42, 54)
  oval(brush, '#FFF6D2', x + 21, y + 14, 30, 38)
  oval(brush, '#FFFFFF', x + 28, y + 23, 16, 20)
}

const GEAR = { wide: 80, tall: 74 }

/**
 * The gear laid out on the works floor, 80 by 74, `pieces` of it made, 0 to 8, clockwise from the top. The rest is chalk.
 * Painted on the floor, so people walk over it.
 */
export function gearOnFloor(brush: Brush, x: number, y: number, pieces: number) {
  for (let down = 0; down < GEAR.tall; down++) {
    for (let across = 0; across < GEAR.wide; across++) {
      const colour = gearAt(across - (GEAR.wide - 1) / 2, (down - (GEAR.tall - 1) / 2) * GEAR.wide / GEAR.tall, pieces)
      if (colour)
        box(brush, colour, x + across, y + down, 1, 1)
    }
  }
}

/** What colour the gear is, so far across and down from its middle. Nothing outside it, in the hole, or between two pieces. */
function gearAt(across: number, down: number, pieces: number) {
  const out = Math.hypot(across, down)
  // Once round is 8, from the top.
  const turn = ((Math.atan2(across, -down) / Math.PI * 4) + 8) % 8
  const within = turn % 1
  const fromGap = Math.min(within, 1 - within) * out * Math.PI / 4
  if (out < 19 || out > 40)
    return undefined
  if (turn < pieces) {
    if (fromGap < 0.6)
      return undefined
    if (out > 35)
      return Math.abs(turn * 4 % 1 - 0.5) < 0.25 ? '#FFE9A8' : undefined
    if (out > 33.6)
      return '#FFE08A'
    return out < 23 ? '#C98622' : '#F2B53A'
  }
  const isLine = out < 20 || (out > 34 && out < 35) || (fromGap > 0.6 && fromGap < 1.6 && out < 35)
  return isLine ? 'rgba(255, 253, 244, 0.7)' : undefined
}
