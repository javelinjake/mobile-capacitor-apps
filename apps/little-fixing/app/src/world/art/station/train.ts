import type { Brush } from '../paint'
import { oval, roundThing } from '../kit/shapes'
import { box, outlined, picture, PLUM } from '../paint'
import { paintVisitor } from '../people'

/** The one train: cream over wine red, with somewhere to drive it from at both ends, because there is nowhere to turn round. */
export const TRAIN = { width: 206, height: 68 }
/** From its left edge to the middle of its doors. */
export const TRAIN_DOOR = 112

const CREAM_SIDE = '#FFE9C4'
const WINE = '#8E2338'

export function paintTrain(look: string) {
  const isOpen = look === 'open'
  const { width, height } = TRAIN
  return picture(width, height, (brush) => {
    box(brush, 'rgba(32, 18, 58, 0.3)', 4, height - 4, width - 8, 4)
    for (const x of [18, 42, 142, 166])
      wheel(brush, x, height - 17)
    // What is under it.
    outlined(brush, '#33456E', 8, 53, width - 16, 7)
    box(brush, '#4F6FA8', 9, 54, width - 18, 1)
    // The roof, and then the side down to the skirt. The ends lean back.
    outlined(brush, '#D8D2C0', 10, 0, width - 20, 9)
    box(brush, '#EFEAD9', 11, 1, width - 22, 2)
    for (const vent of [36, 74, 150]) {
      outlined(brush, '#BDB5A4', vent, 0, 16, 4)
    }
    outlined(brush, CREAM_SIDE, 4, 6, width - 8, 30)
    outlined(brush, WINE, 1, 34, width - 2, 21)
    box(brush, CREAM_SIDE, 5, 30, width - 10, 4)
    box(brush, '#B8344A', 2, 34, width - 4, 3)
    box(brush, '#5F1828', 2, 50, width - 4, 4)
    box(brush, 'rgba(255, 255, 255, 0.5)', 5, 7, width - 10, 1)
    for (const [index, x] of [28, 50, 72, 132, 154].entries())
      carriageWindow(brush, x, index)
    for (const end of [7, width - 21])
      cab(brush, end)
    for (const lamp of [3, width - 8]) {
      box(brush, PLUM, lamp - 1, 40, 7, 6)
      box(brush, '#FFE08A', lamp, 41, 5, 4)
    }
    doors(brush, TRAIN_DOOR - 14, isOpen)
  })
}

function wheel(brush: Brush, x: number, y: number) {
  roundThing(brush, '#3A3458', x, y, 15, 15)
  oval(brush, '#5A5280', x + 3, y + 3, 9, 9)
  oval(brush, '#9A92B4', x + 5, y + 5, 5, 5)
}

/** Lamps on inside, and a face at three of them. */
function carriageWindow(brush: Brush, x: number, index: number) {
  outlined(brush, '#33456E', x, 11, 20, 18)
  box(brush, '#FFD98A', x + 2, 13, 16, 14)
  box(brush, '#FFF3C4', x + 2, 13, 6, 5)
  if (index % 2 === 0)
    brush.drawImage(paintVisitor(index).down.stand, 0, 0, 14, 13, x + 3, 14, 14, 13)
}

function cab(brush: Brush, x: number) {
  outlined(brush, '#33456E', x, 10, 14, 17)
  box(brush, '#6FA9C9', x + 2, 12, 10, 13)
  box(brush, '#A9D6E8', x + 2, 12, 5, 5)
}

/** Two sliding doors, 28 across: shut, with a window in each, or open on the light. */
function doors(brush: Brush, x: number, isOpen: boolean) {
  outlined(brush, '#5F1828', x, 7, 28, 48)
  if (isOpen) {
    box(brush, '#FFBE5B', x + 5, 11, 18, 40)
    box(brush, '#FFD98A', x + 5, 11, 18, 12)
    box(brush, '#C98B56', x + 5, 44, 18, 7)
    // A pole to hold, and the doors slid back.
    box(brush, '#C98622', x + 13, 11, 2, 33)
    for (const leaf of [x + 2, x + 23])
      box(brush, '#B8344A', leaf, 10, 3, 42)
    return
  }
  for (const leaf of [x + 2, x + 15]) {
    box(brush, '#B8344A', leaf, 10, 11, 42)
    outlined(brush, '#33456E', leaf + 1, 13, 9, 17)
    box(brush, '#FFD98A', leaf + 3, 15, 5, 13)
  }
  box(brush, PLUM, x + 13, 10, 2, 42)
}
