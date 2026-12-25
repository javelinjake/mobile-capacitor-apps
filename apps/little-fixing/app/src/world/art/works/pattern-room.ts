import type { Brush } from '../paint'
import { tones } from '../kit/colours'
import { paintTableLamp } from '../kit/lamps'
import { paintPlanChest } from '../kit/machines'
import { hangs, line, oval, roundThing } from '../kit/shapes'
import { backDoor } from '../kit/ways'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** The room where everything in the village was drawn, once. */

export type Drawers = 'broken' | 'forked' | 'mended'

/** The chest. Bex got one drawer open with a fork, and the fork is still in it. With its pulls on, one is out. 46 by 60. */
export function paintDrawers(look: Drawers) {
  return picture(50, 58, (brush) => {
    brush.drawImage(paintPlanChest({ hasPulls: look === 'mended' }), 0, 4)
    if (look === 'forked') {
      box(brush, PLUM, 31, 33, 7, 3)
      box(brush, '#EEF2F6', 32, 34, 9, 1)
      box(brush, '#98A1B3', 40, 33, 3, 3)
    }
    if (look !== 'mended')
      return
    // One of them out, with a drawing in it as big as the drawer.
    outlined(brush, '#A2683A', 1, 40, 22, 11)
    box(brush, '#5B3426', 2, 41, 20, 4)
    box(brush, '#D3E2F4', 3, 41, 18, 3)
    box(brush, '#6F8FD0', 5, 42, 5, 1)
    box(brush, '#6F8FD0', 12, 42, 7, 1)
    box(brush, PLUM, 9, 48, 7, 2)
    box(brush, CORAL, 9, 47, 7, 2)
  })
}

const BLUE = '#3E68B0'
const DEEP_BLUE = '#33579A'
const INK = '#E6F1FB'

type Subject = 'hinge' | 'hook' | 'handle' | 'gear' | 'railing' | 'wheel' | 'bolt'

const subjects: Record<Subject, (brush: Brush, x: number, y: number) => void> = {
  hinge: (brush, x, y) => {
    for (const side of [-6, 1])
      ringBox(brush, x + side, y - 3, 6, 7)
    box(brush, INK, x, y - 5, 1, 11)
  },
  hook: (brush, x, y) => {
    box(brush, INK, x, y - 5, 1, 7)
    box(brush, INK, x - 4, y + 2, 5, 1)
    box(brush, INK, x - 4, y, 1, 2)
    box(brush, INK, x - 1, y - 6, 3, 1)
  },
  handle: (brush, x, y) => {
    box(brush, INK, x - 6, y - 1, 12, 1)
    box(brush, INK, x - 6, y - 1, 1, 5)
    box(brush, INK, x + 5, y - 1, 1, 5)
    box(brush, INK, x - 5, y + 5, 3, 1)
    box(brush, INK, x + 3, y + 5, 3, 1)
  },
  gear: (brush, x, y) => {
    for (let tooth = 0; tooth < 12; tooth++) {
      const turn = tooth / 6 * Math.PI
      box(brush, INK, Math.round(x + Math.cos(turn) * 7), Math.round(y + Math.sin(turn) * 7), 2, 2)
      box(brush, INK, Math.round(x + Math.cos(turn) * 3), Math.round(y + Math.sin(turn) * 3), 1, 1)
    }
  },
  railing: (brush, x, y) => {
    for (let bar = -8; bar <= 8; bar += 4)
      box(brush, INK, x + bar, y - 3, 1, 8)
    box(brush, INK, x - 9, y - 3, 19, 1)
    box(brush, INK, x - 9, y + 3, 19, 1)
  },
  wheel: (brush, x, y) => {
    for (let spoke = 0; spoke < 8; spoke++) {
      const turn = spoke / 4 * Math.PI
      line(brush, INK, x, y, Math.round(x + Math.cos(turn) * 6), Math.round(y + Math.sin(turn) * 6))
    }
  },
  bolt: (brush, x, y) => {
    ringBox(brush, x - 3, y - 5, 7, 4)
    ringBox(brush, x - 1, y - 2, 3, 8)
  },
}

function ringBox(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, INK, x, y, wide, 1)
  box(brush, INK, x, y + tall - 1, wide, 1)
  box(brush, INK, x, y, 1, tall)
  box(brush, INK, x + wide - 1, y, 1, tall)
}

/** One blueprint with something from the village on it, and a peg to hold it up. */
function blueprint(brush: Brush, x: number, y: number, wide: number, tall: number, subject: Subject) {
  shade(brush, x + 1, y + 2, wide, tall, 0.2)
  box(brush, BLUE, x, y, wide, tall)
  box(brush, DEEP_BLUE, x, y + tall - 2, wide, 2)
  box(brush, '#6F92D0', x, y, wide, 1)
  const middle = { x: x + Math.floor(wide / 2), y: y + Math.floor(tall / 2) }
  subjects[subject](brush, middle.x, middle.y)
  // Signed, every one, in the corner.
  box(brush, INK, x + wide - 5, y + tall - 3, 1, 1)
  box(brush, INK, x + wide - 3, y + tall - 3, 1, 1)
  box(brush, YELLOW, middle.x, y - 1, 2, 3)
}

/** The drawings, out of their drawers and pegged up on a string at each side of the window. 158 by 38. */
export function paintPinnedUp() {
  return picture(158, 40, (brush) => {
    for (const [from, to] of [[0, 70], [107, 158]] as const) {
      for (let along = 0; along <= to - from; along++)
        box(brush, '#5B3426', from + along, 3 + hangs(along / (to - from), 3), 1, 1)
    }
    blueprint(brush, 2, 5, 20, 24, 'hinge')
    blueprint(brush, 25, 6, 19, 28, 'gear')
    blueprint(brush, 47, 5, 21, 22, 'handle')
    blueprint(brush, 109, 5, 21, 28, 'wheel')
    blueprint(brush, 133, 6, 21, 25, 'bolt')
  })
}

/** The big board, tipped up, with its lamp. Bex has a sheet on it once there is something to copy. 48 by 44. */
export function paintDrawingBoard(isInUse: boolean) {
  const wood = tones('honey')
  return picture(50, 48, (brush) => {
    shade(brush, 2, 43, 44, 5)
    for (const leg of [4, 38]) {
      outlined(brush, tones('chestnut').dark, leg, 24, 5, 22)
      box(brush, tones('chestnut').main, leg + 1, 25, 1, 19)
    }
    box(brush, PLUM, 6, 36, 34, 3)
    box(brush, tones('chestnut').main, 7, 37, 32, 1)
    outlined(brush, wood.main, 0, 12, 48, 21)
    box(brush, wood.light, 1, 13, 46, 1)
    box(brush, wood.shade, 1, 29, 46, 3)
    // The sheet on it, and the ruler that slides up and down.
    box(brush, isInUse ? CREAM : '#EDE3CF', 6, 14, 30, 14)
    if (isInUse) {
      box(brush, '#6F8FD0', 10, 17, 8, 1)
      box(brush, '#6F8FD0', 10, 17, 1, 7)
      box(brush, '#6F8FD0', 17, 17, 1, 7)
      line(brush, '#6F8FD0', 22, 24, 31, 17)
      box(brush, '#6F8FD0', 22, 24, 10, 1)
      roundThing(brush, CORAL, 39, 20, 7, 7)
      box(brush, '#6E4530', 41, 22, 3, 2)
    }
    box(brush, '#A2683A', 2, 25, 44, 2)
    box(brush, '#E9C78F', 2, 25, 44, 1)
    // One sharp pencil.
    box(brush, YELLOW, 26, 29, 9, 1)
    box(brush, PLUM, 35, 29, 1, 1)
    brush.drawImage(paintTableLamp({ tone: 'green', base: 'brass' }), 35, 0)
  })
}

/** Railings, and the pier: rolled up in a bin. 16 by 34. */
export function paintRolls() {
  return picture(16, 38, (brush) => {
    shade(brush, 0, 34, 16, 4)
    for (const [x, y, colour] of [[2, 8, '#D3E2F4'], [9, 11, CREAM], [5, 0, '#D3E2F4'], [11, 5, '#F7D9A8'], [7, 13, '#EDE3CF']] as const) {
      outlined(brush, colour, x, y, 5, 26)
      oval(brush, PLUM, x + 1, y + 1, 3, 2)
    }
    outlined(brush, tones('navy').main, 0, 20, 16, 17)
    box(brush, tones('navy').light, 1, 21, 14, 1)
    box(brush, tones('brass').main, 1, 25, 14, 1)
  })
}

/** The small door at the back. Shut, there is a note under it. Open, there is the hill, and a path going up. 22 by 42. */
export function paintHillDoor(isOpen: boolean, hasNote = false) {
  return picture(24, 44, (brush) => {
    if (!isOpen) {
      backDoor(brush, 0, 0, { door: 'navy', frame: 'cream' })
      shade(brush, 3, 32, 16, 2, 0.35)
      // Half of it is still under the door.
      note(brush, 6, 31)
      return
    }
    const cream = tones('cream')
    box(brush, PLUM, 0, 0, 22, 32)
    box(brush, cream.main, 1, 1, 20, 31)
    box(brush, cream.shade, 20, 2, 1, 30)
    box(brush, '#BFE6F7', 3, 3, 16, 12)
    box(brush, '#E6F6FC', 5, 5, 6, 2)
    // The hill, and the path up it. It goes up for some time.
    for (let row = 0; row < 18; row++)
      box(brush, row < 2 ? '#8FD67E' : '#6CBF63', 3 + Math.max(0, 6 - row * 2), 11 + row, 16 - Math.max(0, 6 - row * 2), 1)
    for (const [y, x, wide] of [[13, 13, 2], [15, 11, 3], [17, 9, 3], [19, 8, 4], [21, 9, 4], [23, 10, 5], [25, 10, 6], [27, 9, 8], [29, 8, 9]] as const)
      box(brush, '#EBD9A8', x, y, wide, 2)
    box(brush, '#FFF3C4', 3, 31, 16, 1)
    // The door itself, folded back.
    box(brush, PLUM, 19, 3, 4, 30)
    box(brush, tones('navy').main, 20, 4, 2, 28)
    if (hasNote)
      note(brush, 6, 33)
  })
}

/** From Ida, about a knob. */
function note(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x + 1, y, 11, 9)
  box(brush, '#FFFDF4', x + 2, y, 9, 8)
  for (const [row, wide] of [[2, 6], [4, 7], [6, 3]] as const)
    box(brush, '#8B83B0', x + 3, y + row, wide, 1)
}

/** The day coming in at the door along the floor. 34 by 30. */
export function paintDoorDay() {
  return picture(40, 34, (brush) => {
    for (let row = 0; row < 34; row++) {
      const out = Math.round(row * 0.36)
      brush.globalAlpha = 0.6 * (1 - row / 38)
      box(brush, '#FFF6D2', 12 - out, row, 16 + out * 2, 1)
    }
  })
}
