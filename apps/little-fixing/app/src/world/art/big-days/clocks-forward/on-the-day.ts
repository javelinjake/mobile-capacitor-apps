import type { Brush } from '../../paint'
import { line, oval, roundThing } from '../../kit/shapes'
import { clock } from '../../kit/wall-things'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, YELLOW } from '../../paint'
import { paintLabel } from './parts'

/**
 * The clocks as you come up to them. Every one has a luggage label on it in Arthur’s writing, so that you know it when you see
 * it, and the label goes green once it is on. A clock too high to reach has a stepladder under it.
 */

/** 22 by 40, with the label hanging off the side. */
export function paintLadder(isDone: boolean): HTMLCanvasElement {
  return picture(24, 42, (brush) => {
    shade(brush, 1, 38, 20, 4, 0.3)
    for (const [colour, wide] of [[PLUM, 4], ['#E2B07A', 2]] as const) {
      const inset = (4 - wide) / 2
      line(brush, colour, 6 + inset, 1 + inset, 2 + inset, 37, wide)
      line(brush, colour, 14 + inset, 1 + inset, 18 + inset, 37, wide)
    }
    for (const [x, y, wide] of [[6, 2, 11], [5, 11, 14], [4, 20, 16], [3, 29, 18]] as const)
      outlined(brush, '#C98A4E', x, y, wide, 4)
    paintLabel(brush, 10, 5, isDone)
  })
}

/** Pulled out from the wall, so that you can get at it: 18 by 40. */
export function paintCooker(isDone: boolean): HTMLCanvasElement {
  return picture(22, 44, (brush) => {
    shade(brush, 1, 40, 19, 4, 0.3)
    outlined(brush, CREAM, 1, 4, 18, 38)
    box(brush, '#C9CED8', 2, 11, 16, 3)
    for (const ring of [3, 11])
      oval(brush, PLUM, ring, 11, 6, 3)
    outlined(brush, '#1E1A2E', 3, 5, 14, 6)
    for (const [x, wide] of [[5, 2], [8, 1], [10, 2], [13, 2]] as const)
      box(brush, isDone ? '#7FD48E' : YELLOW, x, 7, wide, 2)
    for (const knob of [4, 8, 12])
      box(brush, CORAL, knob, 16, 3, 2)
    outlined(brush, '#5A5280', 4, 21, 12, 13)
    box(brush, '#F2B53A', 6, 27, 8, 3)
    box(brush, '#8B83B0', 5, 22, 10, 2)
    paintLabel(brush, 9, 14, isDone)
  })
}

/** On the good cake stand, out of the draught: 20 by 46. */
export function paintCuckooStand(isDone: boolean): HTMLCanvasElement {
  return picture(24, 48, (brush) => {
    shade(brush, 2, 44, 18, 4, 0.3)
    outlined(brush, '#8A5A3C', 9, 28, 4, 16)
    outlined(brush, '#A2683A', 3, 42, 16, 4)
    outlined(brush, '#C98A4E', 1, 26, 20, 4)
    outlined(brush, '#A2683A', 3, 10, 16, 17)
    for (let row = 0; row < 9; row++) {
      box(brush, PLUM, 9 - row, 2 + row, 4 + row * 2, 1)
      box(brush, '#2F8A57', 10 - row, 2 + row, 2 + row * 2, 1)
    }
    box(brush, PLUM, 10, 1, 2, 1)
    clock(brush, 6, 14, { hours: isDone ? 10 : 9, minutes: 0, size: 11, rim: 'walnut' })
    // She has a look out, until it is done.
    if (!isDone) {
      box(brush, '#33211A', 9, 6, 4, 5)
      box(brush, '#6FA9C9', 9, 7, 4, 3)
      box(brush, YELLOW, 10, 9, 2, 1)
    }
    paintLabel(brush, 11, 26, isDone)
  })
}

/** Over Dev’s chest of drawers, which has the four of them on it already: 32 by 24, and only the label. */
export function paintDevsLabel(isDone: boolean): HTMLCanvasElement {
  return picture(32, 28, brush => paintLabel(brush, 10, 4, isDone))
}

/** 26 by 30. It has been told that it is a special day. */
export function paintSmallSundial(isDone: boolean): HTMLCanvasElement {
  return picture(28, 36, (brush) => {
    shade(brush, 4, 31, 20, 5, 0.3)
    outlined(brush, '#C9C1AE', 8, 14, 11, 20)
    box(brush, '#E2DCCB', 9, 15, 2, 18)
    box(brush, '#9C9484', 15, 15, 3, 18)
    outlined(brush, '#C9C1AE', 5, 31, 17, 4)
    box(brush, '#7FA66A', 6, 32, 6, 2)
    roundThing(brush, '#9C9484', 1, 9, 25, 10)
    roundThing(brush, '#E2DCCB', 1, 7, 25, 10)
    line(brush, '#5A5280', 13, 12, isDone ? 17 : 21, isDone ? 15 : 13)
    for (let row = 0; row < 8; row++)
      box(brush, row === 7 ? PLUM : '#C98A4E', 12, 4 + row, 1 + Math.round(row * 0.6), 1)
    paintLabel(brush, 14, 16, isDone)
  })
}

/** A trestle, and the four flaps on it: 32 by 26. */
export function paintFlapTable(isDone: boolean): HTMLCanvasElement {
  return picture(32, 28, (brush) => {
    shade(brush, 2, 24, 28, 4, 0.3)
    for (const leg of [3, 26])
      outlined(brush, '#7A4A33', leg, 13, 4, 13)
    outlined(brush, '#C98A4E', 0, 9, 32, 7)
    const flaps = isDone ? [3, 11] : [2, 9, 16, 23]
    for (const x of flaps) {
      outlined(brush, '#33456E', x, 4, 7, 8)
      box(brush, x === 9 ? YELLOW : CREAM, x + 2, 7, 3, 2)
    }
    paintLabel(brush, 17, 11, isDone)
  })
}

/** On a crate, where he can see it from the belt: 22 by 36. */
export function paintAlarmOnCrate(isDone: boolean): HTMLCanvasElement {
  return picture(24, 38, (brush) => {
    shade(brush, 1, 34, 19, 4, 0.3)
    outlined(brush, '#A2683A', 1, 19, 18, 17)
    for (const plank of [24, 30])
      box(brush, '#7A4A33', 2, plank, 16, 1)
    for (const foot of [6, 12])
      box(brush, PLUM, foot, 17, 2, 3)
    for (const bell of [3, 11])
      roundThing(brush, '#EBCB7A', bell, 1, 7, 6)
    roundThing(brush, '#4F8FCB', 3, 4, 15, 15)
    clock(brush, 5, 6, { hours: 10, minutes: 0, size: 11, rim: 'steel' })
    paintLabel(brush, 10, 21, isDone)
  })
}

/** Turned round, for once, to face the room: 22 by 44. */
export function paintColeStand(isDone: boolean): HTMLCanvasElement {
  return picture(26, 46, (brush) => {
    shade(brush, 3, 42, 18, 4, 0.3)
    for (const [side, x] of [[-1, 3], [1, 20]] as const) {
      for (let step = 0; step < 4; step++)
        box(brush, '#7D74A8', x - side * -step * 1, 9 + step % 2, 1, 7 - step)
    }
    outlined(brush, '#2B2140', 4, 3, 16, 41)
    box(brush, '#6B5F8C', 5, 4, 1, 39)
    roundThing(brush, '#E8641C', 5, 5, 14, 14)
    oval(brush, '#F6E7C8', 7, 7, 10, 10)
    box(brush, PLUM, 12, 8, 1, 5)
    line(brush, '#B23F3A', 12, 12, isDone ? 8 : 9, isDone ? 11 : 9)
    outlined(brush, '#5A5280', 8, 22, 8, 17)
    box(brush, YELLOW, 11, 23, 1, 7)
    roundThing(brush, YELLOW, 9, 29, 6, 6)
    paintLabel(brush, 12, 20, isDone)
  })
}

const HANDLE = ['..kkkkkk', '..k....k', '..k....k', '..k.....', '.kkk....', 'kkkkk...', 'kkkkk...', '.kkk....']

/** The end of the winding gear, where Cyril has stopped for his sandwich: 22 by 30. */
export function paintWindingBox(isDone: boolean): HTMLCanvasElement {
  return picture(24, 32, (brush) => {
    shade(brush, 1, 28, 19, 4, 0.3)
    outlined(brush, '#2F8A57', 1, 10, 18, 20)
    box(brush, '#7FD48E', 2, 11, 16, 2)
    box(brush, '#1F6B47', 2, 26, 16, 3)
    roundThing(brush, '#F2B53A', 4, 14, 11, 11)
    box(brush, PLUM, 8, 18, 3, 3)
    stamp(brush, HANDLE, { k: '#5A5280' }, 9, 3)
    box(brush, CORAL, 15, 5, 3, 4)
    // Half of it is still there.
    if (!isDone)
      sandwich(brush, 2, 5)
    paintLabel(brush, 10, 13, isDone)
  })
}

function sandwich(brush: Brush, x: number, y: number) {
  outlined(brush, CREAM, x, y, 9, 6)
  box(brush, '#7FD48E', x + 1, y + 2, 7, 1)
  box(brush, CORAL, x + 1, y + 3, 7, 1)
}
