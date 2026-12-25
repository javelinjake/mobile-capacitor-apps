import type { Brush } from '../paint'
import { paintUnits } from '../kit/cookery'
import { paintDrawers } from '../kit/cupboards'
import { paintBed } from '../kit/furniture'
import { line, oval, roundThing } from '../kit/shapes'
import { paintMusicBox, paintPosy } from '../kit/small-things'
import { paintBicycle } from '../kit/street-things'
import { paintLaundry, paintWasher } from '../kit/wash-things'
import { box, CORAL, CREAM, mirrored, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintPerson } from '../people'

/** What the people in the flats have. Most of it is broken, and one of them did it. */

/** The digger, 38 by 26, on the bath mat. */
export function paintDigger({ isMended, scoop = 0 }: { isMended: boolean, scoop?: number }) {
  return picture(40, 30, (brush) => {
    mat(brush)
    if (isMended)
      workingDigger(brush, scoop)
    else
      lyingInState(brush)
  })
}

function mat(brush: Brush) {
  outlined(brush, '#8FD6CC', 1, 18, 38, 12)
  box(brush, '#C4EFE6', 2, 19, 36, 1)
  for (let tuft = 3; tuft < 38; tuft += 4)
    box(brush, '#C4EFE6', tuft, 24, 2, 1)
}

function diggerBody(brush: Brush, x: number, y: number) {
  outlined(brush, YELLOW, x, y + 6, 17, 9)
  box(brush, '#FFE08A', x + 1, y + 7, 15, 2)
  outlined(brush, YELLOW, x + 1, y, 9, 8)
  box(brush, '#A9D6E8', x + 3, y + 2, 5, 4)
}

function wheel(brush: Brush, x: number, y: number) {
  roundThing(brush, '#3A3458', x, y, 7, 7)
  box(brush, '#C9CED8', x + 3, y + 3, 1, 1)
}

/** Four wheels, a cushion on the scoop, and what used to be inside the cushion. */
function workingDigger(brush: Brush, scoop: number) {
  diggerBody(brush, 5, 8 - (scoop ? 1 : 0))
  line(brush, PLUM, 21, 15, 28, 9 - scoop, 4)
  line(brush, '#E9A52E', 21, 15, 28, 9 - scoop, 2)
  outlined(brush, '#C98622', 26, 10 - scoop, 6, 7)
  outlined(brush, '#F093B4', 27, 3 - scoop, 12, 8)
  box(brush, '#FBC9DB', 28, 4 - scoop, 10, 2)
  box(brush, CREAM, 34, 8 - scoop, 3, 3)
  wheel(brush, 5, 19)
  wheel(brush, 16, 19)
  for (const [x, y] of [[28, 21], [32, 19], [35, 23], [29, 25]] as const)
    box(brush, '#FFFFFF', x, y, 3, 2)
}

/** The mat, with the tea towel folded on it. The digger has gone to bed. */
export function paintEmptyMat() {
  return picture(40, 30, (brush) => {
    mat(brush)
    outlined(brush, CREAM, 12, 19, 15, 8)
    box(brush, '#F7C9C2', 13, 21, 13, 1)
    box(brush, '#F7C9C2', 13, 24, 13, 1)
    box(brush, '#E8604E', 16, 20, 1, 6)
  })
}

/** Three wheels, under a tea towel, with flowers. You may be asked to say a few words. */
function lyingInState(brush: Brush) {
  diggerBody(brush, 5, 7)
  line(brush, PLUM, 21, 18, 29, 21, 4)
  line(brush, '#E9A52E', 21, 18, 29, 21, 2)
  wheel(brush, 4, 18)
  box(brush, PLUM, 17, 21, 3, 2)
  // The tea towel, pulled up to its chin.
  for (let row = 0; row < 12; row++) {
    const x = 9 - Math.floor(row / 4)
    box(brush, PLUM, x - 1, 10 + row, 17 + Math.floor(row / 3), 1)
    box(brush, row % 4 < 2 ? CREAM : '#F7C9C2', x, 10 + row, 15 + Math.floor(row / 3), 1)
  }
  for (const stripe of [11, 16, 21])
    box(brush, '#E8604E', stripe, 10, 1, 12)
  box(brush, PLUM, 8, 9, 16, 1)
  box(brush, PLUM, 6, 22, 21, 1)
  brush.drawImage(paintPosy(), 29, 7)
}

/** Marta's drawers with the doorbell on top, 30 by 42: in nineteen pieces, or one. */
export function paintDoorbell(isWhole: boolean) {
  return picture(30, 40, (brush) => {
    brush.drawImage(paintDrawers({ tone: 'honey', wide: 30, rows: 3 }), 0, 2)
    if (isWhole) {
      outlined(brush, CREAM, 9, 0, 12, 8)
      roundThing(brush, CORAL, 12, 1, 6, 6)
      return
    }
    for (const [x, y, colour] of [[3, 4, '#C9CED8'], [6, 6, CORAL], [9, 4, '#E9B13F'], [12, 6, '#C9CED8'], [14, 3, CREAM], [18, 6, '#4B6BE0'], [20, 4, '#E9B13F'], [23, 6, '#C9CED8'], [25, 4, CORAL]] as const) {
      box(brush, PLUM, x - 1, y - 1, 4, 4)
      box(brush, colour, x, y, 2, 2)
    }
    // A spring, which got the furthest.
    for (let turn = 0; turn < 4; turn++)
      box(brush, '#98A1B3', 26 + turn % 2, 9 + turn * 2, 2, 1)
  })
}

/** Wren, tucked in as far as she would let anybody. With the digger, once it has all its wheels. */
function sleeper(brush: Brush, isHoldingIt: boolean) {
  const { stand, blink } = paintPerson('Wren').down
  const top = stand.height - 20
  brush.drawImage(blink, 0, top, 14, 13, 9, 11, 14, 13)
  // Eyes shut, not only in the middle of a blink.
  box(brush, PLUM, 12, 18, 2, 1)
  box(brush, PLUM, 19, 18, 2, 1)
  box(brush, PLUM, 1, 24, 31, 1)
  if (!isHoldingIt)
    return
  diggerBody(brush, 9, 23)
  wheel(brush, 8, 34)
  wheel(brush, 19, 34)
  // An arm over it, and a hand on the new wheel.
  outlined(brush, '#48BDAA', 6, 25, 4, 9)
  outlined(brush, '#48BDAA', 24, 26, 4, 8)
  outlined(brush, '#F0BE9A', 22, 33, 5, 5)
}

/** Wren's bed, 33 by 58, with what is under it sticking out in order. Later on some of it has a pillow. */
export function paintWrensBed(hasMended: boolean, wren?: 'asleep' | 'holding it') {
  return picture(34, 60, (brush) => {
    brush.drawImage(paintBed({ blanket: 'yellow', wood: 'honey', wide: 33 }), 0, 0)
    if (wren)
      sleeper(brush, wren === 'holding it')
    shade(brush, 2, 48, 30, 10, 0.3)
    outlined(brush, '#C9CED8', 2, 47, 7, 7)
    box(brush, PLUM, 4, 49, 3, 3)
    outlined(brush, '#8FA3E8', 8, 49, 6, 7)
    outlined(brush, CORAL, 14, 46, 5, 8)
    roundThing(brush, '#48BDAA', 18, 49, 8, 8)
    outlined(brush, YELLOW, 25, 47, 6, 8)
    line(brush, PLUM, 28, 46, 32, 42)
    if (hasMended) {
      outlined(brush, CREAM, 12, 52, 20, 7)
      roundThing(brush, '#48BDAA', 14, 47, 8, 8)
      outlined(brush, CORAL, 23, 48, 6, 6)
    }
  })
}

/** Marta's suitcase, 26 by 27, open, with a tomato in it. It has three tomatoes on. */
export function paintSuitcaseGarden() {
  return picture(26, 27, (brush) => {
    shade(brush, 1, 24, 24, 3)
    outlined(brush, '#75273F', 1, 8, 23, 10)
    box(brush, '#A03A50', 2, 9, 21, 7)
    for (const [fromX, toX, toY] of [[8, 5, 6], [12, 13, 2], [16, 19, 5]] as const)
      line(brush, '#2F8A57', fromX, 17, toX, toY, 2)
    for (const [x, y] of [[1, 4], [9, 0], [16, 3], [6, 8], [14, 8]] as const) {
      outlined(brush, '#48B06E', x, y, 8, 5)
      box(brush, '#7FD48E', x + 1, y + 1, 4, 1)
    }
    for (const [x, y] of [[4, 7], [16, 6], [11, 11]] as const)
      roundThing(brush, CORAL, x, y, 5, 5)
    outlined(brush, '#A03A50', 0, 15, 25, 10)
    box(brush, '#CE5C64', 1, 16, 23, 1)
    box(brush, '#6E4530', 2, 15, 21, 2)
    for (const lock of [5, 18])
      box(brush, '#FFE08A', lock, 19, 2, 3)
    outlined(brush, '#75273F', 10, 18, 6, 4)
  })
}

/** Mrs Lall's drawers, 32 by 42, the top one open on its folded cloth. Wound, the dancer turns. */
export function paintMusicDrawer({ hasKey, frame = 0 }: { hasKey: boolean, frame?: number }) {
  return picture(32, 44, (brush) => {
    brush.drawImage(paintDrawers({ tone: 'walnut', wide: 31, rows: 3 }), 0, 6)
    // The drawer, pulled right out, with the cloth in it.
    outlined(brush, '#43261F', 1, 12, 29, 8)
    box(brush, '#FFFDF4', 3, 13, 25, 6)
    box(brush, '#E7DCEB', 3, 16, 25, 1)
    outlined(brush, '#7A4A33', 0, 19, 31, 9)
    box(brush, '#9C6242', 1, 20, 29, 1)
    for (const knob of [7, 22])
      box(brush, '#FFE08A', knob, 23, 2, 2)
    brush.drawImage(paintMusicBox({ hasKey, frame }), 6, 3)
  })
}

/** Dev's bed, 31 by 57, and the sign on the end of it. */
export function paintDevsBed(isSleptIn: boolean) {
  return picture(34, 56, (brush) => {
    brush.drawImage(paintBed({ blanket: 'navy', wood: 'walnut', wide: 33 }), 0, 0)
    if (isSleptIn) {
      roundThing(brush, '#E7DCEB', 9, 12, 13, 8)
      line(brush, '#1C2742', 4, 30, 14, 36)
      line(brush, '#1C2742', 14, 36, 29, 28)
    }
    outlined(brush, CREAM, 6, 41, 21, 10)
    box(brush, CORAL, 9, 44, 15, 1)
    box(brush, CORAL, 11, 47, 11, 1)
  })
}

const CLOCKS = [CORAL, TEAL, YELLOW, '#8FA3E8']

/** Four alarm clocks on a chest, 30 by 40. One of them faces the wall, and one of them would like to go off. */
export function paintAlarmClocks(isRinging = false) {
  return picture(32, 42, (brush) => {
    brush.drawImage(paintDrawers({ tone: 'walnut', wide: 31, rows: 2 }), 0, 12)
    CLOCKS.forEach((colour, index) => {
      const x = 1 + index * 7 + (isRinging && index === 1 ? 1 : 0)
      const y = 5 + index % 2 * 3
      for (const bell of [x, x + 4])
        box(brush, PLUM, bell, y - 2, 3, 3)
      roundThing(brush, colour, x, y, 8, 9)
      if (index === 2) {
        box(brush, '#C98622', x + 3, y + 3, 2, 3)
        return
      }
      oval(brush, CREAM, x + 2, y + 2, 4, 5)
      box(brush, PLUM, x + 4, y + 3, 1, 2)
    })
  })
}

/** The toaster, and one slice, on its way up or not. 32 by 48. */
export function paintToastUnit(isUp: boolean) {
  return picture(32, 48, (brush) => {
    brush.drawImage(paintUnits({ wide: 32, tone: 'plum', worktop: 'steel' }), 0, 3)
    if (isUp) {
      outlined(brush, '#C98B56', 7, 0, 9, 8)
      box(brush, '#E9B479', 8, 1, 7, 2)
    }
    outlined(brush, '#C9CED8', 4, 4, 15, 10)
    box(brush, '#EEF2F6', 5, 5, 13, 2)
    box(brush, PLUM, 7, 5, 9, 1)
    box(brush, CORAL, 17, isUp ? 7 : 10, 3, 2)
    outlined(brush, YELLOW, 22, 5, 8, 9)
    box(brush, '#FFE08A', 23, 7, 6, 2)
  })
}

/** The washing machine, 26 by 34. It is on its way out, and it has a sock. */
export function paintWalkingWasher({ hasFoot, frame = 0 }: { hasFoot: boolean, frame?: number }) {
  return picture(28, 34, (brush) => {
    brush.drawImage(paintWasher({ hasFoot, frame, isOn: true }), 1, 1)
    if (hasFoot) {
      outlined(brush, '#48BDAA', 18, 28, 6, 4)
      return
    }
    // The hose, still hoping.
    line(brush, '#8D95AE', 0, 30, 3, 22, 2)
    box(brush, CORAL, 12, 0, 5, 3)
    box(brush, CORAL, 15, 0, 3, 5)
  })
}

export const paintDevsLaundry = () => paintLaundry({ tone: 'honey' })

/** Two bicycles, locked to each other, 46 by 32. */
export function paintTwoBicycles() {
  return picture(48, 32, (brush) => {
    brush.drawImage(mirrored(paintBicycle('#4F8FCB')), 14, 0)
    brush.drawImage(paintBicycle(CORAL), 0, 8)
    // Lock, chain, and another lock.
    for (const [x, y] of [[20, 18], [22, 20], [24, 21], [26, 21], [28, 20], [30, 18]] as const)
      box(brush, '#EEF2F6', x, y, 2, 1)
    outlined(brush, YELLOW, 23, 21, 6, 6)
    outlined(brush, YELLOW, 30, 16, 6, 6)
  })
}

/** A cushion somebody has put out for the cat, 24 by 8. */
export function paintCatsCushion() {
  return picture(26, 9, (brush) => {
    shade(brush, 1, 6, 24, 3)
    outlined(brush, '#8FA3E8', 0, 0, 26, 8)
    box(brush, '#C9CBF0', 2, 1, 22, 2)
  })
}
