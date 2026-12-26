import type { Brush } from '../paint'
import { asItIs } from '../kit/months'
import { roof } from '../kit/roofs'
import { stones, within } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** Pat's greenhouse: glass all over, tomatoes to the roof. 112 by 78, painted straight on to the ground. */
export const GREENHOUSE = { width: 112, height: 78 }

/** From one bar to the next. */
const PANE = 17

export function greenhouse(brush: Brush, x: number, y: number) {
  shade(brush, x - 3, y + 72, 118, 7, 0.3)
  box(brush, PLUM, x + 4, y + 26, 104, 52)
  inside(brush, x + 5, y + 28, { air: '#BFE0D6', far: '#A6CFC2', isLit: false })
  frame(brush, x, y)
  roof(brush, x, y, 112, { kind: 'glass', deep: 30, lean: 9 })
  // The tops of the tomatoes, seen through the slope.
  for (const [across, down] of [[14, 20], [19, 17], [25, 21], [36, 19], [42, 21], [50, 18], [56, 21], [66, 19], [71, 21]] as const)
    box(brush, 'rgba(47, 138, 87, 0.3)', x + across, y + down, 7, 25 - down)
}

/** Six canes of tomatoes and a bench along the back, seen through the glass. */
function inside(brush: Brush, x: number, y: number, { air, far, isLit }: { air: string, far: string, isLit: boolean }) {
  within(brush, x, y, 102, 41, () => {
    box(brush, air, x, y, 102, 41)
    box(brush, far, x, y + 22, 102, 19)
    if (isLit)
      box(brush, '#FFF3C4', x + 8, y + 2, 60, 14)
    for (let plant = 0; plant < 5; plant++)
      asItIs(() => tomato(brush, x + 4 + plant * 15, y + 3 + (plant % 2) * 3))
    // The trough they stand in.
    outlined(brush, '#8A5A3C', x + 1, y + 32, 78, 9)
    box(brush, '#A9714C', x + 2, y + 33, 76, 2)
  })
}

function tomato(brush: Brush, x: number, y: number) {
  box(brush, '#8A6B4A', x + 5, y, 1, 32)
  for (const [across, down] of [[1, 2], [5, 6], [0, 11], [6, 15], [1, 20], [5, 24]] as const) {
    box(brush, '#1F6B45', x + across, y + down + 1, 7, 5)
    box(brush, '#2F8A57', x + across, y + down, 7, 4)
    box(brush, '#48B06E', x + across + 1, y + down, 4, 2)
  }
  for (const [across, down] of [[8, 4], [1, 9], [8, 13], [0, 17], [9, 21], [3, 25]] as const) {
    box(brush, '#B23F3A', x + across, y + down, 4, 4)
    box(brush, CORAL, x + across, y + down, 3, 3)
    box(brush, '#FF9A86', x + across, y + down, 1, 1)
  }
}

/** Cream bars, a low brick foot, and a glass door at the right hand end. */
function frame(brush: Brush, x: number, y: number) {
  for (let bar = x + 4; bar <= x + 90; bar += PANE)
    box(brush, CREAM, bar, y + 28, 2, 41)
  box(brush, CREAM, x + 5, y + 45, 84, 1)
  stones(brush, x + 5, y + 69, 102, 8, { width: 8, height: 4 }, { gap: '#A9543D', faces: ['#C46A50', '#C46A50', '#CB7359'] }, 253)
  box(brush, '#D9CFC0', x + 5, y + 68, 102, 2)
  // Light on the glass, leaning.
  for (const glint of [12, 46, 63]) {
    for (let row = 0; row < 14; row++)
      box(brush, 'rgba(255, 255, 255, 0.55)', x + glint + Math.floor((13 - row) / 2), y + 31 + row, 3, 1)
  }
  box(brush, CREAM, x + 85, y + 30, 21, 47)
  box(brush, '#BFE0D6', x + 88, y + 33, 15, 20)
  box(brush, '#E3F5F2', x + 88, y + 33, 6, 8)
  box(brush, '#A6CFC2', x + 88, y + 56, 15, 17)
  box(brush, '#D8C9AC', x + 85, y + 76, 21, 1)
  box(brush, '#C98622', x + 100, y + 54, 3, 2)
}

/** With the lamp on: the panes go gold and the plants stand out dark against them. For `paintLit`. */
export function greenhouseLit(brush: Brush, x: number, y: number) {
  inside(brush, x + 5, y + 28, { air: '#FFD98A', far: '#F2BC6A', isLit: true })
  for (let bar = x + 4; bar <= x + 90; bar += PANE)
    box(brush, '#A9824E', bar, y + 28, 2, 41)
  box(brush, '#8A6238', x + 84, y + 28, 24, 41)
  box(brush, '#FFD98A', x + 88, y + 33, 15, 20)
  box(brush, '#F2BC6A', x + 88, y + 56, 15, 13)
  // A little of it goes up through the roof.
  for (let row = 0; row < 20; row++)
    box(brush, `rgba(255, 217, 138, ${0.1 + row * 0.018})`, x + 9 - Math.floor(row / 3), y + 5 + row, 94 + Math.floor(row / 3) * 2, 1)
}

/** The four vents along the ridge, shut flat or propped wide open on their clips. 96 by 16. */
export function paintVents(isOpen: boolean) {
  return picture(96, 18, (brush) => {
    for (const x of [2, 27, 52, 77]) {
      if (!isOpen) {
        outlined(brush, '#A6CFC2', x, 8, 17, 9)
        box(brush, CREAM, x + 1, 9, 15, 1)
        continue
      }
      box(brush, PLUM, x, 9, 17, 8)
      box(brush, '#5E9A84', x + 1, 10, 15, 6)
      // The pane, tipped up, and the coral clip at each end of it.
      outlined(brush, '#EAF8FA', x, 0, 17, 9)
      box(brush, '#CFEAEF', x + 1, 4, 15, 4)
      box(brush, CREAM, x + 1, 1, 15, 1)
      for (const clip of [x + 1, x + 13]) {
        box(brush, PLUM, clip, 8, 3, 8)
        box(brush, CORAL, clip + 1, 9, 1, 6)
      }
    }
  })
}
