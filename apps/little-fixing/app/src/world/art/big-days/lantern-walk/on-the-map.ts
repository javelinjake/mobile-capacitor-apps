import type { lanternGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { lanternGame as game } from '@ld/little-fixing-core'
import { partyNow } from '../../kit/big-days'
import { byPixel, dotAt, rgbOf } from '../../kit/glow'
import { roundThing } from '../../kit/shapes'
import { paintWaterButt } from '../../kit/street-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../../paint'
import { holderRoom, lanternHolder, paintLitPane, plainPane, SPILLS } from './pane'

/** What the Lantern Walk puts out: a bench with a printer in a barrow at one end of it, sticks in a water butt, and a rail on the quay. */

const LIT = 'rgba(255, 255, 255, 0.35)'
const SHADED = 'rgba(32, 18, 58, 0.22)'

/** One of the lanterns, `size` pixels to a square, with its hook at the top. */
export function paintLantern(lantern: lanternGame.Lantern, size: number, tint: lanternGame.Tint, isLit: boolean): HTMLCanvasElement {
  const { side, top, bottom } = holderRoom(size)
  const wide = game.ACROSS * size
  return picture(wide + side * 2, wide + top + bottom, (brush) => {
    lanternHolder(brush, side, top, size, 'printed', tint === 'amber' ? CORAL : '#5A5280')
    if (isLit)
      brush.drawImage(paintLitPane(lantern, size, tint), side, top)
    else
      plainPane(brush, lantern, side, top, size)
  })
}

/** The bench, 68 by 40. Wren has the list at this end, and the barrow has the printer in it at the other. */
export function paintWrensBench(isOver: boolean): HTMLCanvasElement {
  const [main] = partyNow()
  return picture(68, 40, (brush) => {
    shade(brush, 1, 36, 66, 4, 0.3)
    for (const leg of [3, 34])
      outlined(brush, '#7A4A33', leg, 24, 5, 15)
    outlined(brush, '#A2683A', 0, 20, 42, 7)
    box(brush, LIT, 1, 21, 40, 1)
    box(brush, SHADED, 1, 25, 40, 1)
    // The folder, the list, and the pencil that cannot leave.
    outlined(brush, main, 4, 17, 11, 6)
    box(brush, CREAM, 6, 18, 7, 1)
    outlined(brush, CREAM, 18, 16, 8, 8)
    for (const row of [18, 20, 22])
      box(brush, '#9A92A4', 20, row, 4, 1)
    box(brush, PLUM, 27, 19, 1, 5)
    box(brush, '#F2B53A', 28, 18, 5, 2)
    // Empty lanterns, waiting for something to go in them.
    if (!isOver)
      outlinedLantern(brush, 33, 9)
    barrow(brush, 42, isOver)
  })
}

function outlinedLantern(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 2, y, 3, 1)
  outlined(brush, CORAL, x, y + 1, 7, 3)
  box(brush, PLUM, x, y + 3, 1, 8)
  box(brush, PLUM, x + 6, y + 3, 1, 8)
  box(brush, CORAL, x + 1, y + 3, 1, 7)
  box(brush, CORAL, x + 5, y + 3, 1, 7)
  outlined(brush, CORAL, x, y + 9, 7, 3)
}

/** A printer sitting up in a wheelbarrow, or asleep in it under a tea towel. */
function barrow(brush: Brush, x: number, isAsleep: boolean) {
  box(brush, PLUM, x + 14, 26, 13, 2)
  box(brush, '#C99A5B', x + 14, 26, 12, 1)
  box(brush, PLUM, x + 18, 29, 3, 9)
  if (isAsleep) {
    outlined(brush, CREAM, x + 1, 8, 19, 17)
    for (let stripe = 3; stripe < 18; stripe += 5)
      box(brush, '#4F8FCB', x + stripe, 9, 1, 15)
    box(brush, SHADED, x + 13, 9, 6, 15)
    roundThing(brush, '#E2B07A', x + 7, 4, 7, 5)
  }
  else {
    outlined(brush, '#5A5280', x + 1, 5, 19, 20)
    box(brush, '#2A1F3D', x + 4, 9, 13, 12)
    box(brush, '#8B83B0', x + 4, 11, 13, 1)
    box(brush, CORAL, x + 9, 12, 3, 3)
    box(brush, '#EEF2F6', x + 6, 19, 9, 2)
    box(brush, '#D9D3DC', x + 8, 17, 5, 2)
    box(brush, LIT, x + 2, 6, 17, 1)
    box(brush, '#F2B53A', x + 16, 22, 2, 2)
  }
  for (let row = 0; row < 8; row++) {
    const inset = Math.floor(row / 2)
    box(brush, PLUM, x - 1 + inset, 22 + row, 23 - inset * 2, 1)
    if (row > 0 && row < 7)
      box(brush, row < 2 ? '#8FD6A8' : '#58B07A', x + inset, 22 + row, 21 - inset * 2, 1)
  }
  roundThing(brush, '#5A5280', x - 2, 29, 10, 10)
  roundThing(brush, '#D9CFC0', x + 1, 32, 4, 4)
}

/** Twelve sticks with a hook on each, and one of them is a rake. Afterwards it is only the rake. 26 by 48. */
export function paintSticks(isOver: boolean): HTMLCanvasElement {
  return picture(26, 48, (brush) => {
    const stick = (foot: number, tip: number, top: number) => {
      for (let y = top; y < 27; y++) {
        const x = Math.round(tip + (foot - tip) * (y - top) / (27 - top))
        box(brush, PLUM, x - 1, y, 3, 1)
        box(brush, '#C99A5B', x, y, 1, 1)
      }
      box(brush, PLUM, tip, top - 2, 3, 1)
      box(brush, PLUM, tip + 2, top - 2, 1, 3)
    }
    if (!isOver) {
      for (const [foot, tip, top] of [[8, 1, 9], [10, 5, 4], [12, 9, 7], [14, 14, 3], [15, 17, 8], [17, 22, 6]] as const)
        stick(foot, tip, top)
    }
    // The rake.
    for (let y = 6; y < 27; y++)
      box(brush, y % 6 === 0 ? '#8A5A3C' : '#B87A52', 19 - Math.floor((y - 6) / 6), y, 2, 1)
    box(brush, PLUM, 15, 4, 11, 2)
    for (let tooth = 15; tooth < 26; tooth += 2)
      box(brush, PLUM, tooth, 1, 1, 3)
    brush.drawImage(paintWaterButt(false), 5, 24)
  })
}

/** Where the lanterns go along the rail. The one in the middle is yours. */
export interface OnTheRail { lantern: lanternGame.Lantern, walkers: readonly lanternGame.Walker[] }

export const RAIL_WIDE = 13 * 16
const RAIL_TALL = 46
/** The top of the bar, from the top of the picture. */
const BAR = 17
const MIDDLE = 104

/** Where each of them hangs, by the middle of it, from the left end of the rail. */
const hooks = (count: number) => Array.from({ length: count }, (_, index) => Math.round(MIDDLE + (index % 2 === 0 ? -1 : 1) * (21 + Math.floor(index / 2) * 14)))

/** The rail along the edge of the quay, by itself or with everybody’s on it. Only the lanterns, with nothing else, is what shines. */
export function paintRail(hung: OnTheRail | null, isOnlyTheLight = false): HTMLCanvasElement {
  return picture(RAIL_WIDE, RAIL_TALL, (brush) => {
    if (!isOnlyTheLight) {
      for (const x of [2, 68, 136, RAIL_WIDE - 7]) {
        shade(brush, x - 1, RAIL_TALL - 3, 8, 3, 0.3)
        outlined(brush, '#8B83B0', x, BAR - 3, 5, RAIL_TALL - BAR + 2)
        box(brush, LIT, x + 1, BAR - 2, 1, RAIL_TALL - BAR)
      }
      outlined(brush, '#B9B2D0', 0, BAR, RAIL_WIDE, 4)
      box(brush, LIT, 1, BAR + 1, RAIL_WIDE - 2, 1)
      for (const x of [MIDDLE, ...hooks(11)])
        box(brush, PLUM, x, BAR + 4, 1, 2)
    }
    if (!hung)
      return
    hung.walkers.forEach(({ lantern, tint }, index) => {
      const theirs = paintLantern(lantern, 1, tint, true)
      brush.drawImage(theirs, hooks(hung.walkers.length)[index]! - Math.floor(theirs.width / 2), BAR + 5 + index % 2)
    })
    const yours = paintLantern(hung.lantern, 2, 'amber', true)
    brush.drawImage(yours, MIDDLE - Math.floor(yours.width / 2), BAR + 1)
  })
}

/** What spills on to the stones, and on to whoever is standing there. Dots, so that it fades. */
export function paintSpill(across: number, down: number, tint: lanternGame.Tint, strength: number): HTMLCanvasElement {
  const [red, green, blue] = rgbOf(SPILLS[tint])
  return byPixel(across * 2, down * 2, (x, y) => {
    const far = Math.hypot((x + 0.5 - across) / across, (y + 0.5 - down) / down)
    const level = Math.floor((1 - far) * 5 + dotAt(x, y)) / 5
    return far >= 1 || level <= 0 ? null : [red, green, blue, Math.round(level * strength * 255)]
  })
}

/** Yours, on its bracket by the front door. 28 by 32. */
export function paintByTheDoor(lantern: lanternGame.Lantern, isLit: boolean): HTMLCanvasElement {
  const yours = paintLantern(lantern, 1, 'amber', isLit)
  return picture(20, 24, (brush) => {
    if (!isLit) {
      box(brush, PLUM, 2, 2, 2, 7)
      box(brush, PLUM, 2, 3, 9, 2)
      box(brush, '#8B83B0', 3, 3, 7, 1)
    }
    brush.drawImage(yours, 10 - Math.floor(yours.width / 2), 5)
  })
}
