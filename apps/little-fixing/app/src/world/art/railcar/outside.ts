import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { oval, roundThing } from '../kit/shapes'
import { box, CREAM, outlined, picture, PLUM, scatter, shade } from '../paint'

/** Arthur's railcar: half a bus, half a train, and all of it polished. Older than the one that comes from away, and shorter. */
export const RAILCAR = { width: 100, height: 44 }

const GREEN = { light: '#6FBF8E', main: '#2F8A57', shade: '#1F6B45', dark: '#174F37' }

/** Side on, with a cab at each end. `isOut` is the door open and the lamps on. */
export function paintRailcar(isOpen: boolean) {
  const { width, height } = RAILCAR
  return picture(width, height, (brush) => {
    shade(brush, 4, height - 4, width - 8, 4, 0.3)
    for (const x of [12, 26, 62, 76])
      wheel(brush, x, height - 13)
    outlined(brush, '#33456E', 6, 31, width - 12, 6)
    // A curved roof, with a chimney for the stove.
    outlined(brush, '#D8D2C0', 7, 3, width - 14, 8)
    box(brush, '#EFEAD9', 9, 4, width - 18, 2)
    outlined(brush, '#5A5280', 70, 0, 5, 5)
    outlined(brush, '#8E8598', 68, 0, 9, 3)
    outlined(brush, '#FFE9C4', 3, 8, width - 6, 14)
    outlined(brush, GREEN.main, 1, 19, width - 2, 15)
    box(brush, GREEN.light, 2, 20, width - 4, 2)
    box(brush, '#F2C14E', 2, 23, width - 4, 1)
    box(brush, GREEN.dark, 2, 31, width - 4, 2)
    for (const x of [22, 35, 66])
      pane(brush, x)
    for (const x of [5, width - 17])
      cab(brush, x)
    writeMiddle(brush, 'Railcar', 14, 25, 32, '#FFE9C4')
    door(brush, 50, isOpen)
    for (const lamp of [1, width - 6]) {
      outlined(brush, isOpen ? '#FFE08A' : '#D8C9AC', lamp, 25, 5, 5)
    }
  })
}

function wheel(brush: Brush, x: number, y: number) {
  roundThing(brush, '#3A3458', x, y, 12, 12)
  oval(brush, '#8E8598', x + 3, y + 3, 6, 6)
}

function pane(brush: Brush, x: number) {
  outlined(brush, '#7A4A33', x, 9, 12, 11)
  box(brush, '#6FA9C9', x + 1, 10, 10, 9)
  box(brush, '#A9D6E8', x + 1, 10, 5, 3)
  // A curtain, held back with a ribbon.
  box(brush, '#E8604E', x + 9, 10, 2, 7)
}

function cab(brush: Brush, x: number) {
  outlined(brush, '#33456E', x, 8, 12, 12)
  box(brush, '#6FA9C9', x + 2, 10, 8, 8)
  box(brush, '#A9D6E8', x + 2, 10, 4, 3)
}

function door(brush: Brush, x: number, isOpen: boolean) {
  outlined(brush, GREEN.dark, x, 7, 14, 28)
  if (isOpen) {
    box(brush, '#FFBE5B', x + 2, 9, 10, 24)
    box(brush, '#FFD98A', x + 2, 9, 10, 9)
    box(brush, '#C98B56', x + 2, 28, 10, 5)
    box(brush, GREEN.main, x + 1, 9, 2, 25)
  }
  else {
    box(brush, GREEN.main, x + 1, 8, 12, 26)
    outlined(brush, '#33456E', x + 3, 10, 8, 10)
    box(brush, '#6FA9C9', x + 4, 11, 6, 8)
    box(brush, '#F2C14E', x + 10, 22, 2, 3)
  }
  // The step down.
  outlined(brush, '#A9805C', x - 1, 35, 16, 4)
}

/** The same, under a sheet, with only its wheels showing and a card tied on. It has the shape of something you would like to look at. */
export function paintSheeted() {
  const { width, height } = RAILCAR
  return picture(width, height, (brush) => {
    shade(brush, 0, height - 4, width, 4, 0.3)
    for (const x of [12, 26, 62, 76])
      wheel(brush, x, height - 13)
    // Over the roof, down the side, and hitched up where somebody has been looking.
    for (let x = 0; x < width; x++) {
      const near = Math.min(x, width - 1 - x)
      const top = near < 3 ? 12 - near * 2 : near < 8 ? 6 - Math.floor((near - 3) / 2) : 3 - (x > 66 && x < 78 ? 3 : 0)
      const hem = 36 + Math.round(1.4 * Math.sin(x / 4.2)) - (x > 48 && x < 62 ? 5 : 0)
      const fold = scatter(Math.floor(x / 5), 2, 433)
      box(brush, PLUM, x, top - (top > 0 ? 1 : 0), 1, hem - top + 2)
      box(brush, fold < 0.35 ? '#A3ADB8' : fold < 0.75 ? '#B9C2CB' : '#CBD3DA', x, top, 1, hem - top)
      box(brush, '#DCE3E8', x, top, 1, 2)
      box(brush, '#8E99A6', x, hem - 2, 1, 2)
    }
    for (const edge of [0, width - 1])
      box(brush, PLUM, edge, 10, 1, 26)
    // Rope, there and back.
    for (const x of [18, 82]) {
      box(brush, '#8A6B4A', x, 3, 2, 33)
      box(brush, '#D9B47C', x, 3, 1, 33)
    }
    outlined(brush, CREAM, 36, 16, 25, 13)
    box(brush, '#8A6B4A', 48, 11, 1, 5)
    writeMiddle(brush, 'Not', 36, 18, 25, PLUM)
    writeMiddle(brush, 'Yet', 36, 23, 25, '#B23F3A')
  })
}

/** Its windows and lamps after dark. */
export function paintRailcarLit() {
  const { width, height } = RAILCAR
  return picture(width, height, (brush) => {
    for (const x of [22, 35, 66]) {
      box(brush, '#FFD98A', x + 1, 10, 8, 9)
      box(brush, '#FFF3C4', x + 1, 10, 4, 3)
    }
    box(brush, '#FFBE5B', 53, 9, 9, 24)
    box(brush, '#FFD98A', 53, 9, 9, 9)
    for (const lamp of [1, width - 6])
      box(brush, '#FFF3C4', lamp + 1, 26, 3, 3)
  })
}
