import type { Brush } from '../paint'
import { oval, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, shade } from '../paint'

/** Pat's greenhouse, up against the side of The Chipped Mug by the allotments lane. Its roof will not stay open, and then it will. */

export const GREENHOUSE = { width: 36, height: 56 }

/** Where each tomato hangs: the biggest one is looking at you. */
const TOMATOES = [[9, 31], [27, 33], [11, 39], [26, 25], [22, 40]] as const
const LOOKING = { x: 14, y: 29 }

export function paintGreenhouse(look: 'broken' | 'mended' | 'breeze', isBlinking = false) {
  const isShut = look === 'broken'
  return picture(GREENHOUSE.width, GREENHOUSE.height, (brush) => {
    shade(brush, 0, 52, 36, 4, 0.3)
    outlined(brush, '#C9EAF0', 2, 20, 32, 28)
    plants(brush, isShut)
    if (isShut)
      steam(brush)
    frame(brush)
    // Right up against the glass.
    looking(brush, isShut, isBlinking)
    roofOf(brush, isShut, look === 'breeze' ? 1 : 0)
    lowWall(brush)
  })
}

function plants(brush: Brush, isPoaching: boolean) {
  const leaf = isPoaching ? '#7E9A4C' : '#2F8A57'
  const light = isPoaching ? '#A3B45E' : '#5FC07A'
  const droop = isPoaching ? 3 : 0
  for (const x of [9, 18, 27]) {
    box(brush, '#8A6238', x, 23, 1, 24)
    for (const [side, y] of [[-4, 24], [1, 28], [-4, 33], [1, 38], [-3, 43]] as const) {
      box(brush, leaf, x + side, y + droop, 4, 3)
      box(brush, light, x + side + 1, y + droop, 2, 1)
    }
  }
  for (const [x, y] of TOMATOES)
    roundThing(brush, isPoaching ? '#E8A07A' : CORAL, x - 3, y + droop, 6, 6)
}

function looking(brush: Brush, isPoaching: boolean, isBlinking: boolean) {
  const droop = isPoaching ? 2 : 0
  const { x, y } = LOOKING
  roundThing(brush, isPoaching ? '#EFA882' : CORAL, x, y + droop, 9, 9)
  box(brush, '#48B06E', x + 3, y + droop, 3, 1)
  if (isBlinking) {
    box(brush, PLUM, x + 2, y + droop + 4, 2, 1)
    box(brush, PLUM, x + 5, y + droop + 4, 2, 1)
    return
  }
  for (const eye of [x + 2, x + 5]) {
    box(brush, '#FFFFFF', eye, y + droop + 3, 2, 2)
    box(brush, PLUM, eye + (isPoaching ? 0 : 1), y + droop + 3 + (isPoaching ? 0 : 1), 1, 1)
  }
}

/** It is very warm in there. */
function steam(brush: Brush) {
  box(brush, 'rgba(255, 255, 255, 0.4)', 3, 21, 30, 6)
  box(brush, 'rgba(255, 255, 255, 0.26)', 3, 27, 30, 5)
  box(brush, 'rgba(255, 255, 255, 0.22)', 3, 41, 30, 6)
  for (const [x, y, tall] of [[6, 27, 8], [13, 24, 5], [24, 28, 9], [30, 25, 6]] as const)
    box(brush, 'rgba(255, 255, 255, 0.75)', x, y, 1, tall)
}

function frame(brush: Brush) {
  for (const x of [2, 12, 23, 33])
    box(brush, '#F4FBFC', x, 20, x === 2 || x === 33 ? 1 : 2, 28)
  for (let row = 0; row < 9; row++)
    box(brush, 'rgba(255, 255, 255, 0.45)', 9 - Math.floor(row / 2), 22 + row, 2, 1)
}

/** Glass on a slope, highest at the café's wall, with one pane that opens. */
function roofOf(brush: Brush, isShut: boolean, lift: number) {
  for (let row = 0; row < 14; row++) {
    const inset = Math.max(0, 5 - Math.floor(row / 2))
    box(brush, PLUM, inset, 8 + row, 36 - inset * 2, 1)
    box(brush, row === 0 || row === 13 ? '#F4FBFC' : isShut ? '#D5E6E6' : '#BFE4EC', inset + 1, 8 + row, 34 - inset * 2, 1)
  }
  box(brush, PLUM, 5, 7, 26, 1)
  box(brush, PLUM, 0, 22, 36, 1)
  for (const x of [11, 24])
    box(brush, '#F4FBFC', x, 9, 1, 12)
  if (isShut) {
    outlined(brush, '#C2D6D6', 12, 9, 12, 11)
    box(brush, '#EAF3F2', 13, 10, 10, 1)
    // The clips that were here.
    for (const x of [13, 21])
      box(brush, PLUM, x, 18, 2, 1)
    return
  }
  // Open: the pane hinged at the ridge and standing out, a dark gap under it, and a new clip at each side.
  outlined(brush, '#4E7C7E', 11, 11, 14, 10)
  outlined(brush, '#EAF8FA', 9, 4 - lift, 18, 9)
  box(brush, '#C9EAF0', 10, 9 - lift, 16, 3)
  box(brush, '#FFFFFF', 12, 6 - lift, 7, 1)
  for (const x of [10, 24])
    outlined(brush, CORAL, x, 11 - lift, 3, 9 + lift)
}

function lowWall(brush: Brush) {
  outlined(brush, '#C46A50', 1, 46, 34, 9)
  for (const y of [49, 52])
    box(brush, '#A9543D', 2, y, 32, 1)
  for (const [x, y] of [[8, 47], [18, 47], [28, 47], [13, 50], [23, 50], [8, 53], [18, 53], [28, 53]] as const)
    box(brush, '#A9543D', x, y, 1, 2)
  box(brush, '#F4FBFC', 1, 45, 34, 2)
  box(brush, '#A9B4C2', 1, 47, 34, 1)
}

/** One lamp left on for them. */
export function paintGreenhouseLit() {
  return picture(GREENHOUSE.width, GREENHOUSE.height, (brush) => {
    box(brush, 'rgba(255, 225, 150, 0.4)', 3, 23, 30, 22)
    oval(brush, 'rgba(255, 243, 196, 0.6)', 13, 23, 10, 6)
  })
}
